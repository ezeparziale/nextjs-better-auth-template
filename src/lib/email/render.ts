import type { ReactNode } from "react"
import { render, toPlainText } from "react-email"

export async function renderEmail(node: ReactNode) {
  const html = await render(node)
  return { html, text: toPlainText(html) }
}
