"use client"

import QRCode from "react-qr-code"
import { Button } from "@/components/ui/button"
import { CopyButton } from "@/components/ui/copy-button"
import { DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function QRCodeSetup({
  totpURI,
  onContinue,
}: {
  totpURI: string
  onContinue: () => void
}) {
  const secret = totpURI ? totpURI.split("secret=")[1]?.split("&")[0] || "" : ""
  let accountName = ""

  if (totpURI) {
    const match = totpURI.match(/^otpauth:\/\/totp\/([^:]+):([^?]+)\?/)
    if (match) {
      accountName = decodeURIComponent(match[2])
    }
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="qr" className="w-full">
        <TabsList className="mb-4 grid w-full grid-cols-2">
          <TabsTrigger value="qr">Scan QR Code</TabsTrigger>
          <TabsTrigger value="manual">Manual Entry</TabsTrigger>
        </TabsList>
        <TabsContent value="qr" className="space-y-4">
          <div className="flex flex-col items-center gap-4">
            <div className="border-border rounded-xl border-2 bg-white p-4 shadow-sm">
              <QRCode size={256} value={totpURI} />
            </div>
            <div className="text-center">
              <p className="text-foreground text-base font-semibold">
                Scan with your authenticator app
              </p>
              <p className="text-muted-foreground text-sm">
                Use Google Authenticator, Authy, or any TOTP app
              </p>
            </div>
          </div>
        </TabsContent>
        <TabsContent value="manual" className="space-y-4">
          <div className="border-border bg-muted/30 space-y-4 rounded-lg border p-4">
            <Label>Enter this key manually in your authenticator app</Label>
            <div className="flex items-center gap-2">
              <Input
                value={secret}
                readOnly
                className="font-mono text-sm"
                aria-label="Secret key for manual entry"
              />
              <CopyButton
                value={secret}
                variant="outline"
                size="icon"
                label="Copy secret key"
                toastMessage="Secret key copied to clipboard"
              />
            </div>
            <div className="border-border space-y-1.5 pt-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Account:</span>
                <span className="text-foreground font-medium">{accountName}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Type:</span>
                <span className="text-foreground font-medium">Time-based (TOTP)</span>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
      <DialogFooter>
        <Button onClick={onContinue}>Continue to verification</Button>
      </DialogFooter>
    </div>
  )
}
