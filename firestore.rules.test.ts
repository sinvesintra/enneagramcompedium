/**
 * Security Rules Specification Verification Matrix for Enneagram Index
 *
 * Covers the "Dirty Dozen" adversarial payloads defined in security_spec.md:
 * 1. Email spoof (email_verified: false) attempting /admins write -> DENIED
 * 2. Self-admin grant on /admins/{myUid} -> DENIED
 * 3. Shadow field (isAdmin: true) on /users/{myUid} -> DENIED
 * 4. Non-owner reading /users/{otherUid} or listing /users -> DENIED
 * 5. Non-admin creating /entries/{id} -> DENIED
 * 6. Invalid trifix ('444') on /entries/{id} -> DENIED
 * 7. Non-admin reading draft entry (visibility: 'draft') -> DENIED
 * 8. Shadow field on /entries/{id} update -> DENIED
 * 9. Spoofed createdBy on /entries/{id} create -> DENIED
 * 10. Forged client createdAt timestamp on /entries/{id} -> DENIED
 * 11. Oversized notes (>2000 chars) or invalid document ID -> DENIED
 * 12. Unsafe URL scheme (javascript:/data:) in typingVideoUrl or imageUrl -> DENIED
 */

export const DIRTY_DOZEN_EXPECTATIONS = [
  'owner_email_unverified_denied',
  'self_admin_grant_denied',
  'user_profile_shadow_role_denied',
  'non_owner_user_pii_read_denied',
  'non_admin_entry_create_denied',
  'invalid_trifix_pattern_denied',
  'non_admin_draft_read_denied',
  'entry_update_shadow_field_denied',
  'entry_spoofed_created_by_denied',
  'entry_forged_timestamp_denied',
  'entry_oversized_or_bad_id_denied',
  'entry_unsafe_url_scheme_denied',
] as const;
