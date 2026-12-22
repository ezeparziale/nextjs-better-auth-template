import type { ReactNode } from "react"
import type { Session } from "better-auth"

export interface SessionListItem {
  session: Session
  deviceType: string
  deviceDescription: string
  locationSlot: ReactNode
}
