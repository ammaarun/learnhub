-- Support server-timed start-then-submit quiz attempt lifecycle.
-- Existing rows receive started_at = NOW() and keep their existing submitted_at.
ALTER TABLE quiz_attempts
    ADD COLUMN started_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE quiz_attempts
    ALTER COLUMN submitted_at DROP NOT NULL,
    ALTER COLUMN submitted_at DROP DEFAULT;
