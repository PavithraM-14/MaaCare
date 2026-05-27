/**
 * MaaCare Authentication Edge Function
 * 
 * Handles ASHA worker login with JWT token generation.
 * Uses bcrypt password verification.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as bcrypt from "https://deno.land/x/bcrypt@v0.4.1/mod.ts";
import { create } from "https://deno.land/x/djwt@v3.0.1/mod.ts";
import { corsHeaders } from "../_shared/cors.ts";

const JWT_SECRET = 'maacare-jwt-secret-2024-healthcare';

serve(async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { phone, password } = await req.json();

    if (!phone || !password) {
      return new Response(
        JSON.stringify({ error: 'Phone number and password are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Fetch ASHA worker by phone
    const { data: worker, error } = await supabase
      .from('asha_workers')
      .select('id, name, phone, password_hash, village, district')
      .eq('phone', phone)
      .maybeSingle();

    if (error || !worker) {
      return new Response(
        JSON.stringify({ error: 'Invalid phone number or password' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify password
    const passwordValid = await bcrypt.compare(password, worker.password_hash);
    if (!passwordValid) {
      return new Response(
        JSON.stringify({ error: 'Invalid phone number or password' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate JWT token
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(JWT_SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify']
    );

    const token = await create(
      { alg: 'HS256', typ: 'JWT' },
      {
        sub: worker.id,
        name: worker.name,
        phone: worker.phone,
        village: worker.village,
        district: worker.district,
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
      },
      key
    );

    return new Response(
      JSON.stringify({
        token,
        worker: {
          id: worker.id,
          name: worker.name,
          phone: worker.phone,
          village: worker.village,
          district: worker.district,
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Auth error:', error);
    return new Response(
      JSON.stringify({ error: 'Authentication service unavailable' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
