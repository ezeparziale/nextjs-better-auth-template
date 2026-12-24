"use client"

import type React from "react"
import { useState } from "react"
import { XIcon } from "lucide-react"
import { toast } from "sonner"
import { validateImageFile } from "@/lib/avatar-utils"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

interface AvatarCardProps {
  currentAvatar?: string | null
  userName: string
  inputId: string
  isPending: boolean
  isDeleting: boolean
  isUploading: boolean
  onImageSelected: (imageSrc: string) => void
  onDelete: () => void
}

export function AvatarCard({
  currentAvatar,
  userName,
  inputId,
  isPending,
  isDeleting,
  isUploading,
  onImageSelected,
  onDelete,
}: AvatarCardProps) {
  const [isReadingFile, setIsReadingFile] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""

    if (!file) return

    const validation = validateImageFile(file)
    if (!validation.valid) {
      toast.error(validation.error)
      return
    }

    setIsReadingFile(true)
    const reader = new FileReader()
    reader.onload = () => {
      onImageSelected(reader.result as string)
      setIsReadingFile(false)
    }
    reader.onerror = () => {
      toast.error("Failed to read image file")
      setIsReadingFile(false)
    }
    reader.readAsDataURL(file)
  }

  const getUserInitials = () => userName.toUpperCase().slice(0, 1)

  return (
    <>
      <Card className="pb-0">
        <CardHeader className="grid auto-rows-min grid-cols-[1fr_auto] items-start gap-2 px-6">
          <CardHeader className="p-0 pr-2">
            <CardTitle>Avatar</CardTitle>
            <CardDescription>
              Click on the avatar to upload a custom one from your files.
            </CardDescription>
          </CardHeader>
          <CardAction className="self-start justify-self-end">
            {isPending ? (
              <Skeleton className="size-20 rounded-full" />
            ) : (
              <div className="relative">
                <Avatar
                  className="size-20 cursor-pointer border transition hover:opacity-80"
                  key={currentAvatar ? "form-avatar" : "form-avatar-no-image"}
                  onClick={() => document.getElementById(inputId)?.click()}
                >
                  <AvatarImage src={currentAvatar || ""} alt={userName} />
                  <AvatarFallback className="cursor-pointer text-xl">
                    {getUserInitials()}
                  </AvatarFallback>
                </Avatar>
                {currentAvatar && (
                  <Button
                    className="absolute inset-e-0 top-0 size-5 cursor-pointer rounded-full border"
                    size="icon"
                    variant="secondary"
                    onClick={onDelete}
                    disabled={isDeleting || isUploading || isReadingFile}
                    aria-label="Remove avatar"
                  >
                    <XIcon />
                  </Button>
                )}
              </div>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter
          className={cn(
            "bg-sidebar flex items-center justify-start rounded-b-xl border-t py-4!",
            currentAvatar && "justify-between gap-4",
          )}
        >
          <CardDescription>
            Upload a profile picture. Recommended size: 256x256px.
          </CardDescription>
        </CardFooter>
      </Card>

      <input
        type="file"
        id={inputId}
        className="sr-only"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        disabled={isUploading || isDeleting || isReadingFile}
      />
    </>
  )
}
