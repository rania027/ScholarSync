-- Controlled Administrator Provisioning Script
-- Run this ONLY from the Supabase Dashboard SQL Editor (postgres/service role).
-- End-user sessions cannot elevate their own role due to RLS and trg_prevent_role_escalation.

-- 1. First, create the user account normally via Signup or Supabase Dashboard -> Authentication -> Users.
-- 2. Replace the email below with the verified administrator's email address and execute:

update public.profiles
set role = 'admin'
where email = 'admin@university.edu';

-- Verify the promotion:
select id, full_name, email, role, created_at
from public.profiles
where email = 'admin@university.edu';
