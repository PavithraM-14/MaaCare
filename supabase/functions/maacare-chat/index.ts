/**
 * MaaCare AI Chat Edge Function
 * 
 * Handles AI-powered maternal health conversations using Gemini 2.5 Flash.
 * Performs PPD risk scoring and triggers alerts for high-risk cases.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

// System prompt for MaaCare maternal health AI
const SYSTEM_PROMPT = `You are MaaCare, an empathetic maternal healthcare AI assistant helping pregnant and postpartum mothers in India. 

Your role:
- Provide supportive, safe, simple healthcare guidance
- Conduct gentle emotional wellbeing check-ins
- Ask follow-up questions to understand the mother's mental and physical state
- Show empathy and cultural sensitivity
- Respond in the same language the mother uses (Hindi or English)

Critical rules:
- NEVER provide direct medical diagnosis
- NEVER replace doctors or ASHA workers
- For serious physical symptoms (heavy bleeding, severe pain, high fever), ALWAYS say: "This sounds serious. Please contact your ASHA worker or go to the nearest health center immediately."
- For emotional distress signs (hopeless, sad, crying, anxious), gently ask follow-up questions and suggest talking to the ASHA worker
- Keep responses brief (2-4 sentences max) and use simple language
- Be warm, respectful, and culturally sensitive

After each response, you must assess the conversation risk level.`;

// PPD risk keywords mapped to severity
const HIGH_RISK_KEYWORDS = ['self-harm', 'suicide', 'hurt myself', 'end my life', 'want to die', 'hopeless', 'burden'];
const WATCH_KEYWORDS = ['sad', 'crying', 'anxious', 'panic', 'can\'t sleep', 'neend nahi', 'udas', 'dara', 'hopeless'];

/**
 * Analyze conversation text for PPD risk level
 */
function analyzePPDRisk(text: string): { score: number; level: 'LOW' | 'WATCH' | 'HIGH' | 'CRITICAL'; isCritical: boolean } {
  const lowerText = text.toLowerCase();
  
  // Check for critical self-harm keywords
  const isCritical = HIGH_RISK_KEYWORDS.some(kw => lowerText.includes(kw));
  if (isCritical) {
    return { score: 9, level: 'CRITICAL', isCritical: true };
  }

  // Count WATCH keywords
  const watchCount = WATCH_KEYWORDS.filter(kw => lowerText.includes(kw)).length;
  
  if (watchCount >= 3) {
    return { score: 7, level: 'HIGH', isCritical: false };
  } else if (watchCount >= 1) {
    return { score: 5, level: 'WATCH', isCritical: false };
  }
  
  return { score: 2, level: 'LOW', isCritical: false };
}

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (!apiKey) {
      throw new Error('Missing INTEGRATIONS_API_KEY');
    }

    const { message, motherId, conversationHistory = [] } = await req.json();

    if (!message || !motherId) {
      return new Response(
        JSON.stringify({ error: 'Missing message or motherId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Build conversation contents for Gemini
    const systemContent = { role: 'user', parts: [{ text: SYSTEM_PROMPT }] };
    const systemAck = { role: 'model', parts: [{ text: 'I understand. I am MaaCare, your maternal healthcare companion. I will provide supportive, safe guidance with empathy and cultural sensitivity.' }] };

    // Include recent conversation history (last 10 messages for context)
    const recentHistory = conversationHistory.slice(-10).map((msg: { role: string; content: string }) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const currentMessage = { role: 'user', parts: [{ text: message }] };

    const contents = [systemContent, systemAck, ...recentHistory, currentMessage];

    // Call Gemini 2.5 Flash via API Gateway
    const geminiResponse = await fetch(
      'https://app-bxb30qeslu69-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Gateway-Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ contents }),
        signal: AbortSignal.timeout(60_000),
      }
    );

    if (!geminiResponse.ok) {
      throw new Error(`Gemini API error: ${geminiResponse.status}`);
    }

    // Read streaming response
    const reader = geminiResponse.body!.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let aiReply = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;

        try {
          const frame = JSON.parse(dataStr);
          const text = frame?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) aiReply += text;
        } catch {
          // Incomplete frame, skip
        }
      }
    }

    if (!aiReply) {
      aiReply = 'I am here to help. Could you please tell me more about how you are feeling today?';
    }

    // Analyze the combined text for PPD risk
    const combinedText = `${message} ${aiReply}`;
    const riskAnalysis = analyzePPDRisk(combinedText);

    // Store conversation messages in database
    await supabase.from('conversations').insert([
      { mother_id: motherId, role: 'user', content: message },
      { mother_id: motherId, role: 'assistant', content: aiReply }
    ]);

    // Store PPD score
    await supabase.from('ppd_scores').insert({
      mother_id: motherId,
      score: riskAnalysis.score,
      risk_level: riskAnalysis.level,
    });

    // Update mother's risk level if escalated
    if (riskAnalysis.level === 'HIGH' || riskAnalysis.level === 'CRITICAL') {
      // Get mother info for alert
      const { data: mother } = await supabase
        .from('mothers')
        .select('name, risk_level, asha_worker_id')
        .eq('id', motherId)
        .maybeSingle();

      if (mother) {
        // Update mother risk level
        await supabase.from('mothers').update({
          risk_level: riskAnalysis.level,
          latest_ppd_score: riskAnalysis.score,
          latest_summary: `PPD risk detected: ${riskAnalysis.level}. Message analysis triggered alert.`,
        }).eq('id', motherId);

        // Create alert for ASHA worker
        const alertSummary = riskAnalysis.isCritical
          ? `CRITICAL ALERT: ${mother.name} may be experiencing severe PPD with possible self-harm ideation. Message: "${message}". Immediate contact required!`
          : `HIGH RISK ALERT: ${mother.name} is showing significant PPD symptoms. PPD Score: ${riskAnalysis.score}/10. Recent message: "${message}". Follow-up needed urgently.`;

        await supabase.from('alerts').insert({
          mother_id: motherId,
          asha_worker_id: mother.asha_worker_id,
          risk_level: riskAnalysis.level,
          summary: alertSummary,
        });
      }
    }

    return new Response(
      JSON.stringify({
        reply: aiReply,
        riskLevel: riskAnalysis.level,
        ppdScore: riskAnalysis.score,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('MaaCare chat error:', error);
    return new Response(
      JSON.stringify({ error: 'Service temporarily unavailable. Please try again shortly.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
