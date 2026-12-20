"use client"

import { useSearchParams } from "next/navigation"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { PageShell } from "@/components/page-shell"
import {
  isProfileTab,
  TAB_DEFINITIONS,
  TAB_PARAM,
} from "../profile/_components/profile-tabs-config"

type SettingsPage = { title: string; description: string }
type FieldShape = { labelWidth: string; inputClassName: string }

function Bar({ className }: { className?: string }) {
  return <Skeleton className={cn("motion-reduce:animate-none", className)} />
}

function FieldGroupSkeleton({ fields }: { fields: FieldShape[] }) {
  return (
    <div className="flex flex-col gap-7">
      {fields.map((field, index) => (
        <div key={index} className="space-y-3">
          <Bar className={cn("h-4", field.labelWidth)} />
          <Bar className={field.inputClassName} />
        </div>
      ))}
    </div>
  )
}

function SkeletonCard({
  titleWidth,
  descriptionWidth = "w-56",
  action,
  children,
  footer,
  footerClassName,
  destructive = false,
  flush = false,
}: {
  titleWidth: string
  descriptionWidth?: string
  action?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  footerClassName?: string
  destructive?: boolean
  flush?: boolean
}) {
  return (
    <Card className={cn(destructive && "border-destructive/40", flush && "pb-0")}>
      <CardHeader>
        <CardTitle>
          <Bar className={cn("h-5", titleWidth)} />
        </CardTitle>
        <CardDescription>
          <Bar className={cn("h-4 max-w-full", descriptionWidth)} />
        </CardDescription>
        {action ? <CardAction>{action}</CardAction> : null}
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
      {footer ? (
        <CardFooter
          className={cn(
            "bg-sidebar justify-end rounded-b-xl border-t py-4!",
            footerClassName,
          )}
        >
          {footer}
        </CardFooter>
      ) : null}
    </Card>
  )
}

function SessionCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Bar className="size-8 rounded-md" />
          <Bar className="h-5 w-40" />
        </div>
        <Bar className="ml-auto hidden h-8 w-20 sm:block" />
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-1">
          <Bar className="h-4 w-48" />
          <Bar className="h-3 w-32" />
        </div>
        <Bar className="mt-2 h-3 w-24" />
      </CardContent>
      <CardFooter className="sm:hidden">
        <Bar className="h-8 w-full" />
      </CardFooter>
    </Card>
  )
}

/**
 * Keeps the section header in place while the page body streams in, so the
 * loading state doesn't shift the layout or re-declare the page's copy.
 */
export function SettingsSectionSkeleton({
  page,
  children,
}: {
  page: SettingsPage
  children: ReactNode
}) {
  return (
    <PageShell page={page} isSection>
      <p className="sr-only" role="status">
        Loading {page.title}…
      </p>
      <div aria-busy="true" aria-hidden="true" inert className="space-y-6">
        {children}
      </div>
    </PageShell>
  )
}

function ProfileTabStripSkeleton() {
  const widths = ["w-16", "w-14", "w-10"]
  return (
    <div className="bg-muted inline-flex h-9 w-fit items-center gap-1 rounded-lg p-[3px]">
      {TAB_DEFINITIONS.map((tab, index) => (
        <Bar key={tab.value} className={cn("h-full", widths[index])} />
      ))}
    </div>
  )
}

function ProfileDetailsSkeleton() {
  return (
    <>
      {/* NameForm */}
      <SkeletonCard
        titleWidth="w-16"
        descriptionWidth="w-64"
        flush
        footer={<Bar className="h-8 w-16" />}
      >
        <FieldGroupSkeleton
          fields={[{ labelWidth: "w-12", inputClassName: "h-9 w-full" }]}
        />
      </SkeletonCard>

      {/* AvatarForm */}
      <Card className="pb-0">
        <CardHeader className="grid auto-rows-min grid-cols-[1fr_auto] items-start gap-2 px-6">
          <div className="space-y-2">
            <CardTitle>
              <Bar className="h-5 w-16" />
            </CardTitle>
            <CardDescription>
              <Bar className="h-4 w-72 max-w-full" />
            </CardDescription>
          </div>
          <CardAction>
            <Bar className="size-20 rounded-full" />
          </CardAction>
        </CardHeader>
        <CardFooter className={cn("justify-start rounded-b-xl border-t py-4!")}>
          <Bar className="h-4 w-72 max-w-full" />
        </CardFooter>
      </Card>

      {/* EmailCard */}
      <SkeletonCard titleWidth="w-14" descriptionWidth="w-40">
        <div className="flex flex-wrap items-center gap-2 rounded-md border p-4">
          <Bar className="h-4 w-48" />
          <Bar className="h-5 w-16" />
          <Bar className="h-5 w-16" />
        </div>
      </SkeletonCard>

      {/* BioForm */}
      <SkeletonCard
        titleWidth="w-10"
        descriptionWidth="w-64"
        flush
        footer={<Bar className="h-8 w-16" />}
      >
        <FieldGroupSkeleton
          fields={[{ labelWidth: "w-10", inputClassName: "h-24 w-full" }]}
        />
      </SkeletonCard>

      {/* PhoneForm */}
      <SkeletonCard
        titleWidth="w-14"
        descriptionWidth="w-64"
        flush
        footer={<Bar className="h-8 w-16" />}
      >
        <FieldGroupSkeleton
          fields={[{ labelWidth: "w-12", inputClassName: "h-9 w-full" }]}
        />
      </SkeletonCard>
    </>
  )
}

function ProfileSocialSkeleton() {
  return (
    <SkeletonCard
      titleWidth="w-28"
      descriptionWidth="w-64"
      flush
      footer={<Bar className="h-8 w-16" />}
    >
      <FieldGroupSkeleton
        fields={Array.from({ length: 4 }, () => ({
          labelWidth: "w-16",
          inputClassName: "h-9 w-full",
        }))}
      />
    </SkeletonCard>
  )
}

function ProfileJobSkeleton() {
  return (
    <SkeletonCard
      titleWidth="w-28"
      descriptionWidth="w-64"
      flush
      footer={<Bar className="h-8 w-16" />}
    >
      <FieldGroupSkeleton
        fields={Array.from({ length: 4 }, () => ({
          labelWidth: "w-20",
          inputClassName: "h-9 w-full",
        }))}
      />
    </SkeletonCard>
  )
}

export function ProfileSettingsSkeleton() {
  // loading.tsx doesn't receive searchParams, so the active tab comes from the URL.
  const param = useSearchParams().get(TAB_PARAM) ?? undefined
  const tab = isProfileTab(param) ? param : "profile"

  return (
    <>
      <ProfileTabStripSkeleton />
      {tab === "profile" ? (
        <ProfileDetailsSkeleton />
      ) : tab === "social" ? (
        <ProfileSocialSkeleton />
      ) : (
        <ProfileJobSkeleton />
      )}
    </>
  )
}

export function SessionsSettingsSkeleton() {
  return (
    <>
      {/* Current session */}
      <SkeletonCard titleWidth="w-40" descriptionWidth="w-64">
        <Card>
          <CardHeader className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <Bar className="size-8 rounded-md" />
              <Bar className="h-5 w-40" />
              <Bar className="h-5 w-32" />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-1">
            <Bar className="h-3 w-24" />
          </CardContent>
        </Card>
      </SkeletonCard>

      {/* Other sessions */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bar className="h-5 w-28" />
              <Bar className="size-5" />
            </div>
            <Bar className="h-4 w-52 max-w-full" />
          </div>
          <Bar className="h-8 w-24" />
        </CardHeader>
        <CardContent className="space-y-4">
          <SessionCardSkeleton />
          <SessionCardSkeleton />
        </CardContent>
      </Card>
    </>
  )
}

export function NotificationsSettingsSkeleton() {
  return (
    <SkeletonCard
      titleWidth="w-44"
      descriptionWidth="w-72"
      flush
      footer={<Bar className="h-8 w-16" />}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Bar className="h-4 w-40" />
          <Bar className="h-4 w-72 max-w-full" />
        </div>
        <Bar className="h-6 w-11 rounded-full" />
      </div>
    </SkeletonCard>
  )
}

export function AccountSettingsSkeleton() {
  return (
    <>
      {/* UpdatePasswordForm (CreatePasswordForm has no fields when OAuth-only) */}
      <SkeletonCard
        titleWidth="w-48"
        descriptionWidth="w-72"
        flush
        footer={<Bar className="h-8 w-20" />}
      >
        <FieldGroupSkeleton
          fields={[
            { labelWidth: "w-28", inputClassName: "h-9 w-full" },
            { labelWidth: "w-20", inputClassName: "h-9 w-full" },
            { labelWidth: "w-32", inputClassName: "h-9 w-full" },
          ]}
        />
      </SkeletonCard>

      {/* TwoFactorAuth: badge action and footer, no body */}
      <SkeletonCard
        titleWidth="w-56"
        descriptionWidth="w-72"
        action={<Bar className="h-5 w-20" />}
        flush
        footer={
          <>
            <Bar className="h-4 w-64 max-w-full" />
            <Bar className="h-8 w-24" />
          </>
        }
        footerClassName="justify-between"
      />

      {/* PasskeyManagement: header action and passkey rows */}
      <SkeletonCard
        titleWidth="w-44"
        descriptionWidth="w-80"
        action={<Bar className="h-8 w-40" />}
      >
        <div className="mb-4 flex items-center justify-between">
          <Bar className="h-4 w-40" />
          <Bar className="h-5 w-20" />
        </div>
        <div className="space-y-3">
          <Bar className="h-20 w-full" />
          <Bar className="h-20 w-full" />
        </div>
      </SkeletonCard>

      {/* DeleteAccountForm */}
      <SkeletonCard
        titleWidth="w-36"
        descriptionWidth="w-72"
        destructive
        flush
        footer={<Bar className="h-8 w-20" />}
        footerClassName="bg-destructive/15 border-t-destructive/40"
      />
    </>
  )
}
