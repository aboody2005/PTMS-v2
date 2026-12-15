/**
 * resetToken.js — server-side helpers for password-reset tokens.
 *
 * Tokens are 6-digit numeric codes (easy to read out / type). Because the
 * space is small (1,000,000), we:
 *   - generate them with Node's CSPRNG (`crypto.randomInt`),
 *   - guarantee no other *active* token already uses the same code, so a code
 *     always maps to exactly one account,
 *   - keep the short expiry + per-IP rate limit on the reset endpoint.
 */
import { randomInt } from 'crypto';

export const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const RESET_TOKEN_REGEX = /^\d{6}$/;

/** Generate a random 6-digit code (100000–999999). */
export function generateSixDigitToken() {
  return String(randomInt(100000, 1000000));
}

/**
 * Generate a 6-digit token that is not currently held by any other profile
 * with an unexpired token, then store it on the given profile.
 *
 * @returns {{ token: string, expiry: string } | null} null if the profile was not found.
 */
export async function issueResetToken(supabaseAdmin, profileId) {
  await purgeExpiredResetTokens(supabaseAdmin);
  const nowIso = new Date().toISOString();

  for (let attempt = 0; attempt < 15; attempt++) {
    const token = generateSixDigitToken();

    // Skip codes already used by someone else's still-valid token
    const { data: clash } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('reset_token', token)
      .gt('reset_token_expiry', nowIso)
      .neq('id', profileId)
      .limit(1);

    if (clash && clash.length > 0) continue;

    const expiry = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();
    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ reset_token: token, reset_token_expiry: expiry })
      .eq('id', profileId)
      .select('id')
      .maybeSingle();

    if (error || !data) return null;
    return { token, expiry };
  }

  throw new Error('Could not allocate a unique reset code');
}

/**
 * Delete every reset code that has passed its expiry time (and any leftover
 * code with no expiry at all). Called whenever the admin list is fetched and
 * whenever a code is issued, so expired codes never linger in the database.
 */
export async function purgeExpiredResetTokens(supabaseAdmin) {
  const nowIso = new Date().toISOString();
  await supabaseAdmin
    .from('profiles')
    .update({ reset_token: null, reset_token_expiry: null })
    .not('reset_token', 'is', null)
    .lte('reset_token_expiry', nowIso);

  await supabaseAdmin
    .from('profiles')
    .update({ reset_token: null, reset_token_expiry: null })
    .not('reset_token', 'is', null)
    .is('reset_token_expiry', null);
}

/** List all currently valid 6-digit reset codes: [{ id, token, expiry }]. */
export async function listActiveResetTokens(supabaseAdmin) {
  await purgeExpiredResetTokens(supabaseAdmin);

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('id, reset_token, reset_token_expiry')
    .not('reset_token', 'is', null)
    .gt('reset_token_expiry', new Date().toISOString());

  if (error) throw error;

  return (data || [])
    .filter((p) => RESET_TOKEN_REGEX.test(String(p.reset_token)))
    .map((p) => ({ id: p.id, token: p.reset_token, expiry: p.reset_token_expiry }));
}

/** Remove any reset token from a profile. Returns true if the profile exists. */
export async function revokeResetToken(supabaseAdmin, profileId) {
  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update({ reset_token: null, reset_token_expiry: null })
    .eq('id', profileId)
    .select('id')
    .maybeSingle();

  return !error && !!data;
}
