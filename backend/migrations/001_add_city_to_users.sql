-- Add the Profile page's City field to the existing users table.
-- Review the target database before applying. This migration is not run by the app.
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
