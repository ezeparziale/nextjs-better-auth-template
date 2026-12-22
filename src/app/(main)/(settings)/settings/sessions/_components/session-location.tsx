import { getApproximateLocation } from "@/lib/geoip"

interface SessionLocationProps {
  ipAddress?: string | null
}

export async function SessionLocation({ ipAddress }: SessionLocationProps) {
  const location = await getApproximateLocation(ipAddress)

  return <>{location || "Unknown"}</>
}
