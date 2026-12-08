import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const APP_ORIGIN = "https://littlebloom-kids.onrender.com";
const corsHeaders = {
  "Access-Control-Allow-Origin": APP_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Vary": "Origin",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (req.headers.get("Origin") !== APP_ORIGIN) return json({ error: "Origin not allowed" }, 403);

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) return json({ error: "A signed-in account is required" }, 401);

  let body: { confirmation?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }
  if (body.confirmation !== "DELETE MY ACCOUNT") {
    return json({ error: "Account deletion confirmation is required" }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const secretKeysValue = Deno.env.get("SUPABASE_SECRET_KEYS");
  const legacyServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  let secretKey = legacyServiceRoleKey ?? "";
  if (secretKeysValue) {
    try {
      const keys = JSON.parse(secretKeysValue) as Record<string, string>;
      secretKey = keys.default || secretKey;
    } catch {
      return json({ error: "Server secret configuration is invalid" }, 500);
    }
  }
  if (!supabaseUrl || !secretKey) {
    return json({ error: "Secure deletion service is not configured" }, 503);
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user) {
    return json({ error: "Your sign-in session is invalid or expired. Sign in again." }, 401);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userData.user.id, false);
  if (deleteError) return json({ error: "Account could not be deleted. Please try again." }, 500);
  return json({ success: true });
});
