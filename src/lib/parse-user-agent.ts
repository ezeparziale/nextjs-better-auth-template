import "server-only"
import { UAParser } from "ua-parser-js"
import { getApproximateLocation } from "./geoip"

export interface UserAgentInfo {
  browser: string
  browserVersion: string
  os: string
  osVersion: string
  deviceType: string
  deviceModel: string | undefined
  deviceDescription: string
}

export interface ParsedUserAgent extends UserAgentInfo {
  location: string
  ipAddress: string
}

export function parseUserAgentInfo(userAgent?: string | null): UserAgentInfo {
  const parser = new UAParser(userAgent || "")
  const result = parser.getResult()

  const browser = result.browser.name || "Unknown Browser"
  const browserVersion = result.browser.version
    ? ` ${result.browser.version.split(".")[0]}`
    : ""
  const os = result.os.name || "Unknown OS"
  const osVersion = result.os.version ? ` ${result.os.version}` : ""
  const deviceType = result.device.type || "desktop"
  const deviceModel = result.device.model
  const deviceDescription = `${browser}${browserVersion} on ${os}${osVersion}${
    deviceModel ? ` (${deviceModel})` : ""
  }`

  return {
    browser,
    browserVersion,
    os,
    osVersion,
    deviceType,
    deviceModel,
    deviceDescription,
  }
}

export async function parseUserAgent(session: {
  ipAddress?: string | null
  userAgent?: string | null
}): Promise<ParsedUserAgent> {
  const info = parseUserAgentInfo(session.userAgent)
  const location = await getApproximateLocation(session.ipAddress)

  return {
    ...info,
    location,
    ipAddress: session.ipAddress || "Unknown",
  }
}
