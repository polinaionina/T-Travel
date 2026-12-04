CREATE SCHEMA IF NOT EXISTS auth;

CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower
    ON orchestrator.users (LOWER(email))
    WHERE email IS NOT NULL;

CREATE TABLE auth.user_credentials (
    user_id BIGINT PRIMARY KEY
        REFERENCES orchestrator.users(id) ON DELETE CASCADE,

    password_hash VARCHAR(255) NOT NULL,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE auth.refresh_tokens (
    id UUID PRIMARY KEY,

    user_id BIGINT NOT NULL
        REFERENCES orchestrator.users(id) ON DELETE CASCADE,

    token_hash VARCHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,

    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_refresh_tokens_user_id
    ON auth.refresh_tokens(user_id);

CREATE INDEX idx_refresh_tokens_expires_at
    ON auth.refresh_tokens(expires_at);