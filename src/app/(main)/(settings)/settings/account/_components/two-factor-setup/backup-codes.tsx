"use client"

import { useState } from "react"
import { AlertTriangle, Check, Copy, Download } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useCopyToClipboard } from "@/components/ui/copy-button"
import { Label } from "@/components/ui/label"

export function BackupCodes({
  backupCodes,
  onComplete,
}: {
  backupCodes: string[]
  onComplete: () => void
}) {
  const [downloaded, setDownloaded] = useState(false)
  const { copied, copy } = useCopyToClipboard({
    toastMessage: "Codes copied to clipboard",
  })

  const handleDownload = () => {
    const codesText = backupCodes.join("\n")
    const blob = new Blob([codesText], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "2fa-backup-codes.txt"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setDownloaded(true)
    toast.info("Codes downloaded")
    setTimeout(() => setDownloaded(false), 2000)
  }

  return (
    <div className="space-y-6">
      <Alert variant="destructive">
        <AlertTriangle />
        <AlertTitle> Important: Save these codes now</AlertTitle>
        <AlertDescription>
          Each code can only be used once. You won&apos;t be able to see them again
          after leaving this page.{" "}
        </AlertDescription>
      </Alert>

      <div className="space-y-3">
        <Label className="text-sm font-medium">Your backup codes</Label>
        <div className="border-border bg-muted/30 grid grid-cols-1 gap-2 rounded-lg border p-4 md:grid-cols-2">
          {backupCodes.map((code, index) => (
            <div
              key={index}
              className="border-border bg-background flex items-center gap-2 rounded-md border px-3 py-2.5 shadow-sm"
            >
              <span className="text-muted-foreground text-xs">#{index + 1}</span>
              <code className="text-foreground flex-1 text-center font-mono text-sm font-semibold">
                {code}
              </code>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button
          variant="outline"
          onClick={() => copy(backupCodes.join("\n"))}
          className="flex-1 bg-transparent"
        >
          {copied ? (
            <>
              <Check className="text-green-600" />
              Copied!
            </>
          ) : (
            <>
              <Copy />
              Copy codes
            </>
          )}
        </Button>
        <Button
          variant="outline"
          onClick={handleDownload}
          className="flex-1 bg-transparent"
        >
          {downloaded ? (
            <>
              <Check className="text-green-600" />
              Downloaded!
            </>
          ) : (
            <>
              <Download />
              Download codes
            </>
          )}{" "}
        </Button>
      </div>

      <Button onClick={onComplete} className="w-full">
        Complete setup
      </Button>
    </div>
  )
}
