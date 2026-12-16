export const siteName = "Nog"

export const siteDescription = `${siteName} is a template for Next.js projects using better-auth.`

export const siteUrl = (process.env.BETTER_AUTH_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
)

export const publicPaths = ["/"] as const
