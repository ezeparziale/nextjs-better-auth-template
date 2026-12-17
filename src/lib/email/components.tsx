import type { ReactNode } from "react"
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "react-email"
import { siteUrl } from "../site"
import { formatEmailDateTime } from "./format"

const isEmailPreview = Boolean(process.env.REACT_EMAIL_INTERNAL_PREVIEW_SERVER_LOCATION)

const logoSrc = isEmailPreview
  ? "/static/icon-192.png"
  : `${siteUrl}/icons/icon-192.png`

interface EmailLayoutProps {
  appName: string
  previewText: string
  heading: ReactNode
  children: ReactNode
  footer: ReactNode
}

export function EmailHeader({ appName }: { appName: string }) {
  return (
    <Section className="pb-2 text-center">
      <Img
        src={logoSrc}
        width={40}
        height={40}
        alt={`${appName} logo`}
        className="mx-auto h-10 w-10 rounded-lg"
      />
    </Section>
  )
}

export function EmailFooter({ children }: { children: ReactNode }) {
  return (
    <>
      <Hr className="mx-0 my-6 w-full border border-solid border-gray-200" />
      <Text className="text-xs leading-6 text-gray-600">{children}</Text>
    </>
  )
}

export function EmailLayout({
  appName,
  previewText,
  heading,
  children,
  footer,
}: EmailLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Tailwind>
        <Body className="mx-auto my-auto bg-white px-2 font-sans">
          <Container className="mx-auto my-10 max-w-[465px] rounded border border-solid border-gray-200 p-5">
            <EmailHeader appName={appName} />
            <Heading className="mx-0 my-6 p-0 text-center text-2xl font-normal text-black">
              {heading}
            </Heading>
            {children}
            <EmailFooter>{footer}</EmailFooter>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  )
}

export function EmailButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Section className="my-8 text-center">
      <Button
        className="rounded-md bg-black px-5 py-3 text-center text-xs font-semibold text-white no-underline"
        href={href}
      >
        {children}
      </Button>
    </Section>
  )
}

export function EmailFallbackLink({ url }: { url: string }) {
  return (
    <Text className="text-sm leading-6 text-black">
      Or copy and paste this URL into your browser:{" "}
      <Link
        href={url}
        className="break-all text-blue-600 no-underline"
        style={{ wordBreak: "break-all" }}
      >
        {url}
      </Link>
    </Text>
  )
}

function normalizeDetailValue(value: string | null | undefined): string | null {
  const normalized = value?.trim()
  if (!normalized) return null

  if (/^(?:unknown(?:\s+(?:browser|os))?|n\/a|not available)$/i.test(normalized)) {
    return null
  }

  return normalized
}

interface EmailSecurityDetailsProps {
  title: string
  browser?: string | null
  os?: string | null
  location?: string | null
  ipAddress?: string | null
  timestamp?: string | Date | null
}

export function EmailSecurityDetails({
  title,
  browser,
  os,
  location,
  ipAddress,
  timestamp,
}: EmailSecurityDetailsProps) {
  const rows = [
    { label: "Browser", value: normalizeDetailValue(browser) },
    { label: "Operating System", value: normalizeDetailValue(os) },
    { label: "Location", value: normalizeDetailValue(location) },
    { label: "IP Address", value: normalizeDetailValue(ipAddress) },
    { label: "Time", value: formatEmailDateTime(timestamp) },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value))

  if (rows.length === 0) return null

  return (
    <Section className="my-6 rounded-md bg-gray-50 p-4">
      <Text className="m-0 mb-2 text-xs font-semibold text-gray-700">{title}</Text>
      {rows.map((row, index) => (
        <Text
          key={row.label}
          className={
            index === rows.length - 1
              ? "m-0 text-sm text-gray-800"
              : "m-0 mb-1 text-sm text-gray-800"
          }
        >
          <strong>{row.label}:</strong> {row.value}
        </Text>
      ))}
    </Section>
  )
}
