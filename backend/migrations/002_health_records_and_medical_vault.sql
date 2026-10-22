-- Additive migration for the authenticated Health Profile and private Medical Vault.
-- Review the target database and take a backup before applying. The application does
-- not run this migration automatically.

ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS emergency_name VARCHAR(200);
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS emergency_relation VARCHAR(100);
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS medical_history TEXT;
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS medications TEXT;
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS lifestyle TEXT;
ALTER TABLE patient_profiles ADD COLUMN IF NOT EXISTS additional_notes TEXT;

CREATE TABLE IF NOT EXISTS medical_documents (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    original_name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    content_type VARCHAR(150) NOT NULL,
    size_bytes INTEGER NOT NULL,
    storage_key VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS ix_medical_documents_user_id
    ON medical_documents(user_id);
