"use client"

import { useCallback, useState } from "react"
import { UploadIcon, ZoomInIcon } from "lucide-react"
import Cropper from "react-easy-crop"
import { toast } from "sonner"
import { getCroppedImg, resizeImage, type CropArea } from "@/lib/avatar-image"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"

interface AvatarCropDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  imageSrc: string | null
  isUploading: boolean
  onConfirm: (blob: Blob) => Promise<void>
}

export function AvatarCropDialog({
  open,
  onOpenChange,
  imageSrc,
  isUploading,
  onConfirm,
}: AvatarCropDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crop avatar</DialogTitle>
          <DialogDescription>
            Adjust the crop area and zoom to get the perfect avatar.
          </DialogDescription>
        </DialogHeader>
        {imageSrc && (
          <AvatarCropContent
            key={imageSrc}
            imageSrc={imageSrc}
            isUploading={isUploading}
            onCancel={() => onOpenChange(false)}
            onConfirm={onConfirm}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function AvatarCropContent({
  imageSrc,
  isUploading,
  onCancel,
  onConfirm,
}: {
  imageSrc: string
  isUploading: boolean
  onCancel: () => void
  onConfirm: (blob: Blob) => Promise<void>
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<CropArea | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const onCropComplete = useCallback((_croppedArea: CropArea, areaPixels: CropArea) => {
    setCroppedAreaPixels(areaPixels)
  }, [])

  const handleConfirm = async () => {
    if (!croppedAreaPixels) return

    setIsProcessing(true)
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels)
      const optimizedBlob = await resizeImage(croppedBlob, 256)
      await onConfirm(optimizedBlob)
    } catch (error) {
      console.error("Avatar processing error:", error)
      toast.error("Failed to process image")
    } finally {
      setIsProcessing(false)
    }
  }

  const isBusy = isUploading || isProcessing

  return (
    <>
      <div className="space-y-4">
        <div className="bg-muted relative h-100 w-full overflow-hidden rounded-lg">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Zoom</label>
            <span className="text-muted-foreground text-sm">
              {Math.round(zoom * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ZoomInIcon className="text-muted-foreground size-4" />
            <Slider
              value={[zoom]}
              min={1}
              max={3}
              step={0.1}
              onValueChange={(value) => setZoom(value[0])}
              className="flex-1"
            />
          </div>
        </div>
      </div>

      <DialogFooter className="pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isUploading}
        >
          Cancel
        </Button>
        <Button type="button" onClick={handleConfirm} disabled={isBusy}>
          {isBusy ? <Spinner /> : <UploadIcon />}
          Upload avatar
        </Button>
      </DialogFooter>
    </>
  )
}
