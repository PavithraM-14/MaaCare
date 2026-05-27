/**
 * MaaCare Authentication Edge Function
 *
 * Handles ASHA worker login with JWT token generation.
 * Uses bcryptjs (npm) for password verification and Web Crypto API for JWT.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import bcryptjs from "npm:bcryptjs@2.4.3";
import { corsHeaders } from "../_shared/cors.ts";

const JWT_SECRET = 'maacare-jwt-secret-2024-healthcare';

// ── Minimal HS256 JWT using Web Crypto API (no external dependency) ──────────
function base64url(input: ArrayBuffer | Uint8Array): string {
  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : input;
  let str = '';
  for (const b of bytes) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createJWT(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encHeader  = base64url(new TextEncoder().encode(JSON.stringify(header)));
  const encPayload = base64url(new TextEncoder().encode(JSON.stringify(payload)));
  const signingInput = `${encHeader}.${encPayload}`;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput));
  return `${signingInput}.${base64url(signature)}`;
}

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

    // Verify password with bcryptjs (npm — reliable in Supabase Edge Runtime)
    const passwordValid = await bcryptjs.compare(password, worker.password_hash);
    if (!passwordValid) {
      return new Response(
        JSON.stringify({ error: 'Invalid phone number or password' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate JWT token using native Web Crypto API
    const token = await createJWT(
      {
        sub: worker.id,
        name: worker.name,
        phone: worker.phone,
        village: worker.village,
        district: worker.district,
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60), // 24 hours
      },
      JWT_SECRET,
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
