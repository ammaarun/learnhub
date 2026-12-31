-- Add token_version column for server-side JWT revocation (logout & role changes).
-- Existing rows default to 0, matching tokens issued before this migration.
ALTER TABLE users
    ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0;
