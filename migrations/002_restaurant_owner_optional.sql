-- Admins may add a restaurant before an owner account exists (owner linked later).
ALTER TABLE restaurants ALTER COLUMN owner_id DROP NOT NULL;
