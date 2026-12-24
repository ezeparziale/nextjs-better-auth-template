"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { BackupCodes } from "./two-factor-setup/backup-codes"
import { PasswordVerificationForm } from "./two-factor-setup/password-verification-form"
import { QRCodeSetup } from "./two-factor-setup/qr-code-setup"
import type { TwoFactorData, TwoFactorSetupStep } from "./two-factor-setup/types"
import { VerificationInput } from "./two-factor-setup/verification-input"

const STEP_NUMBERS: Record<TwoFactorSetupStep, number> = {
  password: 1,
  setup: 2,
  verify: 3,
  backup: 4,
}

const STEP_DESCRIPTIONS: Record<TwoFactorSetupStep, string> = {
  password: "Please enter your password to continue with 2FA setup",
  setup: "Scan the QR code with your authenticator app",
  verify: "Enter the 6-digit code from your authenticator app",
  backup: "Store these codes in a safe place",
}

export default function EnableTwoFactorModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [step, setStep] = useState<TwoFactorSetupStep>("password")
  const [twoFactorData, setTwoFactorData] = useState<TwoFactorData | null>(null)
  const router = useRouter()

  const handleClose = () => {
    onOpenChange(false)
    setStep("password")

    if (step === "backup") {
      setTwoFactorData(null)
      router.refresh()
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        onEscapeKeyDown={(e) => {
          if (step === "backup") e.preventDefault()
        }}
        onPointerDownOutside={(e) => {
          if (step === "backup") e.preventDefault()
        }}
        onInteractOutside={(e) => {
          if (step === "backup") e.preventDefault()
        }}
        showCloseButton={step !== "backup"}
      >
        <DialogHeader>
          <DialogTitle>Enable Two-Factor Authentication</DialogTitle>
          <div className="mt-2 flex items-center gap-2">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={cn(
                  "h-1 flex-1 rounded-full transition-colors",
                  num <= STEP_NUMBERS[step] ? "bg-primary" : "bg-muted",
                )}
              />
            ))}
          </div>
          <DialogDescription className="mt-2">
            {STEP_DESCRIPTIONS[step]}
          </DialogDescription>
        </DialogHeader>

        {step === "password" && (
          <PasswordVerificationForm
            onSuccess={(data) => {
              setTwoFactorData(data)
              setStep("setup")
            }}
          />
        )}
        {step === "setup" && (
          <QRCodeSetup
            totpURI={twoFactorData?.totpURI ?? ""}
            onContinue={() => setStep("verify")}
          />
        )}
        {step === "verify" && (
          <VerificationInput
            onSuccess={() => setStep("backup")}
            onBack={() => setStep("setup")}
          />
        )}
        {step === "backup" && (
          <BackupCodes
            backupCodes={twoFactorData?.backupCodes ?? []}
            onComplete={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
