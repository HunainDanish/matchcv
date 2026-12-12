// Permanently delete the signed-in user. Their CVs, checks, jobs and AI runs go with them (on delete cascade).
import { createClient } from 'npm:@supabase/supabase-js@2';

import { cors, fail, json } from '../_shared/http.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('Use POST.', 405);

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const { data } = await admin.auth.getUser(token);
  if (!data?.user) return fail('Sign in again, then delete your account.', 401);

  const { error } = await admin.auth.admin.deleteUser(data.user.id);
  if (error) {
    console.error('delete failed', error.message);
    return fail("Couldn't delete your account. Try again.", 500);
  }
  return json({ deleted: true });
});
