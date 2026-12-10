-- Classroom joins now run through the JWT-verified join-littlebloom-class Edge Function.
-- Remove the old browser-callable SECURITY DEFINER RPC after the app has moved to the Edge Function.
drop function if exists public.join_class_with_child(text, uuid, boolean);
