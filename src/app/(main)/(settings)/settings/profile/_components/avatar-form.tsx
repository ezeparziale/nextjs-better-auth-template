"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { useSession } from "@/lib/auth/auth-client"
import { AvatarCard } from "./avatar/avatar-card"
import { AvatarCropDialog } from "./avatar/avatar-crop-dialog"

const AVATAR_ENDPOINT = "/api/avatar"

export default function AvatarForm() {
  const router = useRouter()
  const { data: session, isPending, refetch } = useSession()

  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const currentAvatar = session?.user.image

  const handleImageSelected = (src: string) => {
    setImageSrc(src)
    setIsDialogOpen(true)
  }

  const handleDialogOpenChange = (open: boolean) => {
    if (!open) {
      setImageSrc(null)
    }
    setIsDialogOpen(open)
  }

  const handleUpload = async (blob: Blob) => {
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append("file", blob, "avatar.webp")

      const response = await fetch(AVATAR_ENDPOINT, {
        method: "POST",
        body: formData,
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Upload failed")
      }

      toast.success("Avatar updated successfully")
      handleDialogOpenChange(false)
      await refetch()
      router.refresh()
    } catch (error) {
      console.error("Upload error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to upload avatar")
    } finally {
      setIsUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!currentAvatar) return

    setIsDeleting(true)

    try {
      const response = await fetch(AVATAR_ENDPOINT, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || "Delete failed")
      }

      toast.success("Avatar removed successfully")
      await refetch()
      router.refresh()
    } catch (error) {
      console.error("Delete error:", error)
      toast.error(error instanceof Error ? error.message : "Failed to remove avatar")
      throw error
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <AvatarCard
        currentAvatar={currentAvatar}
        userName={session?.user.name || "User"}
        inputId="avatar-upload"
        isPending={isPending}
        isDeleting={isDeleting}
        isUploading={isUploading}
        onImageSelected={handleImageSelected}
        onDelete={handleDelete}
      />
      <AvatarCropDialog
        open={isDialogOpen}
        onOpenChange={handleDialogOpenChange}
        imageSrc={imageSrc}
        isUploading={isUploading}
        onConfirm={handleUpload}
      />
    </>
  )
}
