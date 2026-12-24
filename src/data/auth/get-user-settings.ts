import "server-only"
import { db } from "@/lib/db"

const USER_SETTINGS_SELECT = {
  name: true,
  email: true,
  emailVerified: true,
  bio: true,
  phone: true,
  websiteUrl: true,
  linkedinUrl: true,
  githubUrl: true,
  xUrl: true,
  jobTitle: true,
  company: true,
  department: true,
  location: true,
} as const

export interface UserSettings {
  name: string
  email: string
  emailVerified: boolean
  bio: string
  phone: string
  websiteUrl: string
  linkedinUrl: string
  githubUrl: string
  xUrl: string
  jobTitle: string
  company: string
  department: string
  location: string
}

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: USER_SETTINGS_SELECT,
  })

  if (!user) return null

  return {
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    bio: user.bio ?? "",
    phone: user.phone ?? "",
    websiteUrl: user.websiteUrl ?? "",
    linkedinUrl: user.linkedinUrl ?? "",
    githubUrl: user.githubUrl ?? "",
    xUrl: user.xUrl ?? "",
    jobTitle: user.jobTitle ?? "",
    company: user.company ?? "",
    department: user.department ?? "",
    location: user.location ?? "",
  }
}
