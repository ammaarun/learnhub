-- Create certificates table for course completion credentials.
-- Additive only; never modifies existing tables or data.
CREATE TABLE certificates (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id         UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    verification_code VARCHAR(64) NOT NULL UNIQUE,
    recipient_name    VARCHAR(150) NOT NULL,
    course_title      VARCHAR(200) NOT NULL,
    issued_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, course_id)
);

CREATE INDEX idx_certificates_user ON certificates(user_id);
CREATE INDEX idx_certificates_code ON certificates(verification_code);
