import Link from "next/link"
import { CircleAlertIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { PageShell } from "@/components/page-shell"
import { PROFILE_PAGE } from "../_components/settings-page-configs"

export default function ProfileNotFound() {
  return (
    <PageShell page={PROFILE_PAGE} isSection>
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CircleAlertIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Profile not found</EmptyTitle>
          <EmptyDescription>
            We couldn&apos;t find your profile. It may have been removed.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
      </Empty>
    </PageShell>
  )
}
