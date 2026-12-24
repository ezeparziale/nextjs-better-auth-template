/**
 * Client-side avatar image processing (canvas + object URLs).
 */

export interface CropArea {
  x: number
  y: number
  width: number
  height: number
}

/**
 * Runs a callback with a temporary object URL and always revokes it.
 */
async function withObjectUrl<T>(
  blob: Blob,
  callback: (url: string) => Promise<T>,
): Promise<T> {
  const objectUrl = URL.createObjectURL(blob)

  try {
    return await callback(objectUrl)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Creates an image element from source
 */
function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener("load", () => resolve(image))
    image.addEventListener("error", (error) => reject(error))
    image.setAttribute("crossOrigin", "anonymous")
    image.src = url
  })
}

/**
 * Creates a cropped image from canvas
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: CropArea,
  rotation = 0,
): Promise<Blob> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")

  if (!ctx) {
    throw new Error("No 2d context")
  }

  const maxSize = Math.max(image.width, image.height)
  const safeArea = 2 * ((maxSize / 2) * Math.sqrt(2))

  canvas.width = safeArea
  canvas.height = safeArea

  ctx.translate(safeArea / 2, safeArea / 2)
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.translate(-safeArea / 2, -safeArea / 2)

  ctx.drawImage(
    image,
    safeArea / 2 - image.width * 0.5,
    safeArea / 2 - image.height * 0.5,
  )

  const data = ctx.getImageData(0, 0, safeArea, safeArea)

  canvas.width = pixelCrop.width
  canvas.height = pixelCrop.height

  ctx.putImageData(
    data,
    Math.round(0 - safeArea / 2 + image.width * 0.5 - pixelCrop.x),
    Math.round(0 - safeArea / 2 + image.height * 0.5 - pixelCrop.y),
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Canvas is empty"))
          return
        }
        resolve(blob)
      },
      "image/webp",
      0.9,
    )
  })
}

/**
 * Resizes and optimizes image to target size
 */
export async function resizeImage(blob: Blob, targetSize = 256): Promise<Blob> {
  return withObjectUrl(blob, async (objectUrl) => {
    const image = await createImage(objectUrl)
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")

    if (!ctx) {
      throw new Error("No 2d context")
    }

    canvas.width = targetSize
    canvas.height = targetSize

    ctx.drawImage(image, 0, 0, targetSize, targetSize)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (resizedBlob) => {
          if (!resizedBlob) {
            reject(new Error("Canvas is empty"))
            return
          }
          resolve(resizedBlob)
        },
        "image/webp",
        0.85,
      )
    })
  })
}
