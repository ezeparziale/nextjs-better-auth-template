"use client"

import type React from "react"
import { useRef, useState } from "react"
import { ImageUpIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { validateImageFile } from "@/lib/avatar-utils"
import { cn } from "@/lib/utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

interface AvatarCardProps {
  currentAvatar?: string | null
  userName: string
  inputId: string
  isPending: boolean
  isDeleting: boolean
  isUploading: boolean
  onImageSelected: (imageSrc: string) => void
  onDelete: () => void | Promise<void>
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
  const [isDragActive, setIsDragActive] = useState(false)
  const dragDepthRef = useRef(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const isBusy = isPending || isDeleting || isUploading || isReadingFile

  const openFilePicker = () => {
    if (isBusy) return
    inputRef.current?.click()
  }

  const handleSelectedFile = (file: File | undefined) => {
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    handleSelectedFile(file)
  }

  const hasFiles = (e: React.DragEvent<HTMLDivElement>) =>
    Array.from(e.dataTransfer.types).includes("Files")

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (isBusy || !hasFiles(e)) return
    e.preventDefault()
    dragDepthRef.current += 1
    setIsDragActive(true)
  }

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (isBusy || !hasFiles(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!hasFiles(e)) return
    e.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragActive(false)
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    dragDepthRef.current = 0
    setIsDragActive(false)
    if (isBusy) return

    handleSelectedFile(e.dataTransfer.files?.[0])
  }

  const getUserInitials = () => userName.toUpperCase().slice(0, 1)

  return (
    <>
      <Card
        className={cn(
          "pb-0 transition-shadow duration-160",
          isDragActive && "ring-primary/50 ring-2 ring-inset",
        )}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <CardHeader className="grid auto-rows-min grid-cols-[1fr_auto] items-start gap-4 px-6">
          <CardHeader className="p-0 pr-2">
            <CardTitle>Avatar</CardTitle>
            <CardDescription>
              {currentAvatar
                ? "Upload a new photo or drag and drop an image to replace it."
                : "No profile picture yet. Upload one or drag and drop an image."}
            </CardDescription>
          </CardHeader>
          <CardAction className="self-start justify-self-end">
            {isPending ? (
              <Skeleton className="size-20 rounded-full" />
            ) : (
              <div className="relative">
                <button
                  type="button"
                  onClick={openFilePicker}
                  disabled={isBusy}
                  aria-label={currentAvatar ? "Change avatar" : "Upload avatar"}
                  className={cn(
                    "relative block rounded-full transition-[opacity,box-shadow,transform] duration-160 ease-out outline-none",
                    "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2",
                    "active:scale-[0.97]",
                    "disabled:pointer-events-none disabled:opacity-60",
                    isDragActive && "ring-primary ring-2 ring-offset-2",
                  )}
                >
                  <Avatar
                    className={cn(
                      "size-20 border transition-opacity duration-160",
                      !isBusy && "hover:opacity-80",
                    )}
                    key={currentAvatar ? "form-avatar" : "form-avatar-no-image"}
                  >
                    <AvatarImage src={currentAvatar || ""} alt={userName} />
                    <AvatarFallback className="text-xl">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "bg-background/85 text-foreground pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-full border border-dashed text-[10px] font-medium opacity-0 transition-opacity duration-160",
                      !currentAvatar && !isBusy && "opacity-100",
                      isDragActive && "opacity-100",
                    )}
                  >
                    {isReadingFile ? (
                      <Spinner className="size-4" />
                    ) : (
                      <ImageUpIcon className="size-4" />
                    )}
                    <span>{isDragActive ? "Drop image" : "Upload"}</span>
                  </span>
                </button>
                {currentAvatar && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        className="absolute end-0 top-0 size-6 rounded-full border shadow-sm"
                        size="icon"
                        variant="secondary"
                        disabled={isBusy}
                        aria-label="Remove avatar"
                      >
                        {isDeleting ? (
                          <Spinner className="size-3" />
                        ) : (
                          <XIcon className="size-3" />
                        )}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove avatar?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove your profile picture and show your initials
                          instead.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            void onDelete()
                          }}
                          className={buttonVariants({ variant: "destructive" })}
                        >
                          Remove avatar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter className="bg-sidebar flex items-center justify-between gap-4 rounded-b-xl border-t py-4!">
          <CardDescription>
            JPG, PNG, WebP, or GIF. Max 5MB. Recommended 256x256px.
          </CardDescription>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={openFilePicker}
            disabled={isBusy}
            aria-label={currentAvatar ? "Change photo" : "Upload photo"}
          >
            {isReadingFile ? <Spinner /> : <ImageUpIcon />}
            {currentAvatar ? "Change photo" : "Upload photo"}
          </Button>
        </CardFooter>
      </Card>

      <input
        ref={inputRef}
        type="file"
        id={inputId}
        className="sr-only"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={handleFileChange}
        disabled={isBusy}
      />
    </>
  )
}
