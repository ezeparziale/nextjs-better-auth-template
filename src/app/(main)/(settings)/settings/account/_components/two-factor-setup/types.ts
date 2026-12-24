export type TwoFactorSetupStep = "password" | "setup" | "verify" | "backup"

export type TwoFactorData = {
  totpURI: string
  backupCodes: string[]
}
