-- Adds the CUSTOMER role. Kept in its own migration: Postgres cannot use a new
-- enum value in the same transaction that creates it. Existing rows stay ADMIN.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'CUSTOMER';
