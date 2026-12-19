import { NextResponse, type NextRequest } from "next/server"
import { del, put } from "@vercel/blob"
import { auth } from "@/lib/auth/auth"
import { generateAvatarFilename } from "@/lib/avatar-utils"
import { db } from "@/lib/db"

const imageProviders = [
  "https://lh3.googleusercontent.com",
  "https://avatars.githubusercontent.com",
]

const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
])

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024

function hasValidImageSignature(bytes: Uint8Array, mimeType: string) {
  if (bytes.length < 12) return false

  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  const isGif =
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50

  switch (mimeType) {
    case "image/jpeg":
      return isJpeg
    case "image/png":
      return isPng
    case "image/gif":
      return isGif
    case "image/webp":
      return isWebp
    default:
      return false
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get("file")

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 415 })
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      return NextResponse.json({ error: "File too large" }, { status: 413 })
    }

    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
    if (!hasValidImageSignature(bytes, file.type)) {
      return NextResponse.json({ error: "Invalid image content" }, { status: 400 })
    }

    const filename = generateAvatarFilename()
    const blob = await put(filename, file, {
      access: "public",
      contentType: file.type,
      addRandomSuffix: true,
    })

    await db.user.update({
      where: {
        id: session.user.id,
      },
      data: {
        image: blob.url,
      },
    })

    if (
      session.user.image &&
      !imageProviders.some((provider) => session.user.image?.startsWith(provider))
    ) {
      await del(session.user.image).catch(() => undefined)
    }

    return NextResponse.json({
      url: blob.url,
      filename: blob.pathname,
      size: file.size,
    })
  } catch (error) {
    console.error("Avatar upload error:", error)
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await auth.api.getSession({
      headers: request.headers,
    })

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Delete from Vercel Blob
    if (
      session.user.image &&
      !imageProviders.some((provider) => session.user.image?.startsWith(provider))
    ) {
      await del(session.user.image).catch(() => undefined)
    }

    await db.user.update({
      where: {
        id: session.user.id,
      },
      data: {
        image: null,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Avatar delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
