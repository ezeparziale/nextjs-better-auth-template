-- Drop the issuer identity introduced in 1.7.0-1.7.2 and removed in 1.7.3.
-- Accounts are identified by (providerId, accountId) again.
DROP INDEX IF EXISTS "account_issuer_accountId_uidx";
ALTER TABLE "account" DROP COLUMN IF EXISTS "issuer";
