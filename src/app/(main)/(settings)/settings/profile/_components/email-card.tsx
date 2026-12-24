import type { UserSettings } from "@/data/auth/get-user-settings"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface EmailCardProps {
  user: UserSettings
  isPrimary: boolean
}

export default function EmailCard({ user, isPrimary }: EmailCardProps) {
  const { email, emailVerified } = user
  return (
    <Card>
      <CardHeader>
        <CardTitle>Email</CardTitle>
        <CardDescription>Your email address.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="border-input flex flex-wrap items-center gap-2 rounded-md border p-4">
          <p className="text-sm font-medium">{email ?? "No email"}</p>
          {isPrimary && email && <Badge variant="green-subtle">Primary</Badge>}
          {emailVerified && email && <Badge variant="blue-subtle">Verified</Badge>}
        </div>
      </CardContent>
    </Card>
  )
}
