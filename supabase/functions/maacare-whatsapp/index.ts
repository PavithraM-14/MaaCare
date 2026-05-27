/**
 * MaaCare WhatsApp Webhook Edge Function
 * 
 * Receives incoming WhatsApp messages via Twilio,
 * processes them through Gemini AI, and sends replies.
 * 
 * Message flow: WhatsApp → Twilio → This webhook → Gemini AI → MongoDB → Twilio response
 * 
 * Note: This webhook architecture is ready for Twilio WhatsApp Sandbox integration.
 * Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN environment secrets to activate.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

// PPD risk keywords for immediate detection
const CRITICAL_KEYWORDS = ['self-harm', 'suicide', 'hurt myself', 'end my life', 'want to die'];
const HIGH_RISK_KEYWORDS = ['hopeless', 'burden', 'can\'t go on', 'no point'];
const WATCH_KEYWORDS = ['sad', 'crying', 'anxious', 'panic', 'neend nahi', 'udas', 'dara', 'rona', 'thak'];

// MaaCare system prompt for WhatsApp conversations
const SYSTEM_PROMPT = `You are MaaCare, an empathetic maternal healthcare AI assistant for rural Indian mothers.

Guidelines:
- Respond in the SAME LANGUAGE the mother uses (Hindi/English/mixed)
- Keep responses SHORT (2-3 sentences) - suitable for WhatsApp messages
- Be warm, simple, and culturally sensitive
- For physical danger signs (heavy bleeding, severe pain): "Yeh serious hai. Abhi apni ASHA didi se milein ya paas ke health center jaayein." / "This is serious. Please contact your ASHA worker or nearest health center immediately."
- For emotional distress: Show empathy, ask one gentle follow-up question
- NEVER diagnose, NEVER replace doctors
- If self-harm is mentioned: Immediately escalate and send crisis message`;

function detectRisk(text: string): { level: 'LOW' | 'WATCH' | 'HIGH' | 'CRITICAL'; score: number } {
  const lower = text.toLowerCase();
  if (CRITICAL_KEYWORDS.some(kw => lower.includes(kw))) return { level: 'CRITICAL', score: 9 };
  if (HIGH_RISK_KEYWORDS.some(kw => lower.includes(kw))) return { level: 'HIGH', score: 7 };
  const watchCount = WATCH_KEYWORDS.filter(kw => lower.includes(kw)).length;
  if (watchCount >= 2) return { level: 'HIGH', score: 7 };
  if (watchCount >= 1) return { level: 'WATCH', score: 5 };
  return { level: 'LOW', score: 2 };
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('INTEGRATIONS_API_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const twilioAccountSid = Deno.env.get('TWILIO_ACCOUNT_SID');
    const twilioAuthToken = Deno.env.get('TWILIO_AUTH_TOKEN');
    const twilioWhatsappNumber = Deno.env.get('TWILIO_WHATSAPP_NUMBER') || 'whatsapp:+14155238886';

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Parse Twilio webhook form data
    const formData = await req.formData();
    const incomingMessage = formData.get('Body') as string;
    const fromNumber = formData.get('From') as string; // Format: whatsapp:+91XXXXXXXXXX

    if (!incomingMessage || !fromNumber) {
      return new Response('Missing message data', { status: 400, headers: corsHeaders });
    }

    // Extract phone number from Twilio format
    const phoneNumber = fromNumber.replace('whatsapp:', '');

    // Find or create mother profile
    let { data: mother } = await supabase
      .from('mothers')
      .select('id, name, language, risk_level, asha_worker_id')
      .eq('phone', phoneNumber)
      .maybeSingle();

    if (!mother) {
      // Auto-create new mother profile
      const { data: newMother } = await supabase
        .from('mothers')
        .insert({
          phone: phoneNumber,
          name: 'New Mother',
          language: 'hi', // Default to Hindi for rural India
        })
        .select('id, name, language, risk_level, asha_worker_id')
        .maybeSingle();
      mother = newMother;
    }

    if (!mother) {
      console.error('Failed to find or create mother profile for:', phoneNumber);
      return new Response('Internal error', { status: 500, headers: corsHeaders });
    }

    // Check for non-text content
    const mediaUrl = formData.get('MediaUrl0');
    if (mediaUrl) {
      const voiceReply = 'Main sirf text messages padh sakti hoon. Please apni baat text mein likhein. / I can only read text messages. Please describe your concern in words.';
      await sendTwilioMessage(twilioAccountSid, twilioAuthToken, twilioWhatsappNumber, fromNumber, voiceReply);
      return new Response('<?xml version="1.0" encoding="UTF-8"?><Response></Response>', {
        headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
      });
    }

    // Detect immediate risk from message
    const riskDetection = detectRisk(incomingMessage);

    // Get recent conversation history
    const { data: history } = await supabase
      .from('conversations')
      .select('role, content')
      .eq('mother_id', mother.id)
      .order('created_at', { ascending: false })
      .limit(8);

    const conversationHistory = (history || []).reverse();

    // Generate AI response via Gemini
    let aiReply = '';

    if (riskDetection.level === 'CRITICAL') {
      aiReply = '🆘 Main aapki baat sun rahi hoon. Aap bahut brave hain ki aapne yeh share kiya. Abhi apni ASHA didi ko call karein ya 104 pe call karein (free helpline). Aap akeli nahi hain. / I hear you. Please call your ASHA worker NOW or dial 104 (free health helpline). You are not alone. 💛';
    } else if (apiKey) {
      try {
        const systemContent = { role: 'user', parts: [{ text: SYSTEM_PROMPT }] };
        const systemAck = { role: 'model', parts: [{ text: 'I understand. I am MaaCare, ready to help.' }] };
        const historyContents = conversationHistory.map((msg: { role: string; content: string }) => ({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: msg.content }]
        }));
        const currentMsg = { role: 'user', parts: [{ text: incomingMessage }] };
        const contents = [systemContent, systemAck, ...historyContents, currentMsg];

        const geminiRes = await fetch(
          'https://app-bxb30qeslu69-api-VaOwP8E7dJqa.gateway.appmedo.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Gateway-Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({ contents }),
            signal: AbortSignal.timeout(30_000),
          }
        );

        if (geminiRes.ok) {
          const reader = geminiRes.body!.getReader();
          const decoder = new TextDecoder('utf-8');
          let buf = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += decoder.decode(value, { stream: true });
            const lines = buf.split('\n');
            buf = lines.pop() ?? '';
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const ds = line.slice(5).trim();
              if (!ds || ds === '[DONE]') continue;
              try {
                const frame = JSON.parse(ds);
                const txt = frame?.candidates?.[0]?.content?.parts?.[0]?.text;
                if (txt) aiReply += txt;
              } catch { /* skip */ }
            }
          }
        }
      } catch (e) {
        console.error('Gemini error:', e);
      }
    }

    if (!aiReply) {
      aiReply = 'Namaste! Main MaaCare hoon. Aap kaise hain aaj? / Hello! I am MaaCare. How are you feeling today?';
    }

    // Store conversation
    await supabase.from('conversations').insert([
      { mother_id: mother.id, role: 'user', content: incomingMessage },
      { mother_id: mother.id, role: 'assistant', content: aiReply }
    ]);

    // Store PPD score
    await supabase.from('ppd_scores').insert({
      mother_id: mother.id,
      score: riskDetection.score,
      risk_level: riskDetection.level,
    });

    // Create alert for high-risk cases
    if (riskDetection.level === 'HIGH' || riskDetection.level === 'CRITICAL') {
      await supabase.from('mothers').update({
        risk_level: riskDetection.level,
        latest_ppd_score: riskDetection.score,
      }).eq('id', mother.id);

      await supabase.from('alerts').insert({
        mother_id: mother.id,
        asha_worker_id: mother.asha_worker_id,
        risk_level: riskDetection.level,
        summary: `WhatsApp Alert: ${mother.name} (${phoneNumber}) - ${riskDetection.level} risk detected. Message: "${incomingMessage}"`,
      });
    }

    // Send reply via Twilio if credentials are available
    if (twilioAccountSid && twilioAuthToken) {
      await sendTwilioMessage(twilioAccountSid, twilioAuthToken, twilioWhatsappNumber, fromNumber, aiReply);
    }

    // Return TwiML response
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${aiReply}</Message>
</Response>`;

    return new Response(twiml, {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });

  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    return new Response('Service error', { status: 500, headers: corsHeaders });
  }
});

/**
 * Send a WhatsApp message via Twilio API
 */
async function sendTwilioMessage(
  accountSid: string | undefined,
  authToken: string | undefined,
  from: string,
  to: string,
  body: string
): Promise<void> {
  if (!accountSid || !authToken) return;

  try {
    const credentials = btoa(`${accountSid}:${authToken}`);
    await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ From: from, To: to, Body: body }),
    });
  } catch (e) {
    console.error('Twilio send error:', e);
  }
}
