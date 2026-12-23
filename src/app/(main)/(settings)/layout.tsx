import { NavItem } from "@/types/types"
import { PageHeader } from "@/components/page-header"
import { SidebarNav } from "@/components/section-sidebar-nav"

const settingsNav: NavItem[] = [
  { name: "Profile", href: "/settings/profile" },
  { name: "Sessions", href: "/settings/sessions" },
  { name: "Authentication", href: "/settings/authentication" },
  { name: "Notifications", href: "/settings/notifications" },
  { name: "Account", href: "/settings/account" },
]

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container space-y-6 py-8">
      <PageHeader
        title="Settings"
        description="Manage your account settings and preferences."
        divider
      />

      <div className="flex flex-col gap-6 md:flex-row">
        <SidebarNav items={settingsNav} />
        <div className="flex-1">{children}</div>
      </div>
    </div>
  )
}
