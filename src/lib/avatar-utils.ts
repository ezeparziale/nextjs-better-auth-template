/**
 * Utility functions for avatar validation and naming
 */

/**
 * Validates file type and size
 */
export function validateImageFile(file: File): {
  valid: boolean
  error?: string
} {
  const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
  const maxSize = 5 * 1024 * 1024 // 5MB

  if (!validTypes.includes(file.type)) {
    return {
      valid: false,
      error: "Please upload a valid image file (JPG, PNG, WebP, or GIF)",
    }
  }

  if (file.size > maxSize) {
    return {
      valid: false,
      error: "Image size must be less than 5MB",
    }
  }

  return { valid: true }
}

/**
 * Generates a secure filename for avatar
 */
export function generateAvatarFilename(): string {
  const uuid = crypto.randomUUID()
  return `${uuid}.webp`
}
