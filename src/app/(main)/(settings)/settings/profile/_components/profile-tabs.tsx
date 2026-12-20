"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { ReactNode } from "react"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  isProfileTab,
  TAB_DEFINITIONS,
  TAB_PARAM,
  type ProfileTab,
} from "./profile-tabs-config"

export default function ProfileTabs({
  initialTab,
  children,
}: {
  initialTab: ProfileTab
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()

  const param = searchParams.get(TAB_PARAM) ?? undefined
  const activeTab: ProfileTab = isProfileTab(param) ? param : initialTab

  const handleTabChange = (value: string) => {
    if (!isProfileTab(value)) return

    const params = new URLSearchParams(searchParams.toString())
    params.set(TAB_PARAM, value)
    router.replace(`${pathname}${params.toString() ? `?${params.toString()}` : ""}`, {
      scroll: false,
    })
  }

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange}>
      <TabsList>
        {TAB_DEFINITIONS.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value}>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  )
}
