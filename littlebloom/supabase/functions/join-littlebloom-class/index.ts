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
  const origin = req.headers.get("Origin");
  if (origin !== APP_ORIGIN) {
    return json({ error: "Origin not allowed" }, 403);
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!token) {
    return json({ error: "A signed-in parent account is required" }, 401);
  }

  let body: { joinCode?: unknown; childId?: unknown; consent?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid request body" }, 400);
  }

  const joinCode = typeof body.joinCode === "string" ? body.joinCode.trim().toUpperCase() : "";
  const childId = typeof body.childId === "string" ? body.childId.trim() : "";
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (body.consent !== true) {
    return json({ error: "Parent consent is required to share child progress" }, 400);
  }
  if (!/^[A-Z0-9]{10}$/.test(joinCode) || !uuidPattern.test(childId)) {
    return json({ error: "Enter a valid classroom code and child profile" }, 400);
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
    return json({ error: "Classroom sharing service is not configured" }, 503);
  }

  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await admin.auth.getUser(token);
  if (userError || !userData.user) {
    return json({ error: "Your sign-in session is invalid or expired. Sign in again." }, 401);
  }
  const parentId = userData.user.id;

  const { data: parent, error: parentError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", parentId)
    .maybeSingle();
  if (parentError) {
    return json({ error: "Could not verify the parent account" }, 500);
  }
  if (parent?.role !== "parent") {
    return json({ error: "Only a parent or legal guardian can share a child profile" }, 403);
  }

  const { data: child, error: childError } = await admin
    .from("children")
    .select("id,parent_id")
    .eq("id", childId)
    .maybeSingle();
  if (childError) {
    return json({ error: "Could not verify the child profile" }, 500);
  }
  if (!child || child.parent_id !== parentId) {
    return json({ error: "This child profile does not belong to your account" }, 403);
  }

  const { data: classroom, error: classError } = await admin
    .from("classes")
    .select("id,name,teacher_id,is_active")
    .eq("join_code", joinCode)
    .eq("is_active", true)
    .maybeSingle();
  if (classError) {
    return json({ error: "Could not verify the classroom" }, 500);
  }
  if (!classroom || !classroom.is_active) {
    return json({ error: "Class code not found or inactive" }, 404);
  }

  const { data: teacher, error: teacherError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", classroom.teacher_id)
    .maybeSingle();
  if (teacherError) {
    return json({ error: "Could not verify the classroom owner" }, 500);
  }
  if (teacher?.role !== "teacher") {
    return json({ error: "This classroom is not assigned to a teacher account" }, 403);
  }

  const { data: enrolment, error: enrolmentError } = await admin
    .from("class_enrolments")
    .upsert({
      class_id: classroom.id,
      child_id: childId,
      parent_id: parentId,
      class_name: classroom.name,
      consent_status: "approved",
      consented_at: new Date().toISOString(),
    }, { onConflict: "class_id,child_id" })
    .select("class_id,class_name,teacher_id")
    .single();

  if (enrolmentError || !enrolment) {
    return json({ error: "Could not save classroom sharing. Please try again." }, 500);
  }

  return json({ success: true, class: enrolment });
});
