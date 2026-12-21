import { apiUrl } from '../config/api'

/**
 * Uploads an image file to Toaststick API (Laravel Herd)
 * Falls back to high-res Base64 Data URL if the backend is temporarily offline.
 */
export async function uploadImageFile(
  file: File
): Promise<{ success: boolean; url: string; error?: string }> {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    return {
      success: false,
      url: '',
      error: 'Please select a valid image file (PNG, JPG, WEBP, SVG, or GIF).',
    }
  }

  // Max 10MB check
  if (file.size > 10 * 1024 * 1024) {
    return {
      success: false,
      url: '',
      error: 'Image file size must be less than 10MB.',
    }
  }

  try {
    const formData = new FormData()
    formData.append('image', file)

    const response = await fetch(apiUrl('/api/upload/image'), {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}))
      const msg =
        errData.message ||
        (errData.errors?.image ? errData.errors.image[0] : 'Upload failed')
      throw new Error(msg)
    }

    const data = await response.json()
    if (data.success && data.url) {
      return { success: true, url: data.url }
    } else {
      throw new Error(data.message || 'Image upload failed')
    }
  } catch (err: any) {
    console.warn(
      'Backend upload encountered an issue, falling back to local Data URL:',
      err
    )
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        resolve({
          success: true,
          url: (e.target?.result as string) || '',
        })
      }
      reader.onerror = () => {
        resolve({
          success: false,
          url: '',
          error: err.message || 'Failed to read image file',
        })
      }
      reader.readAsDataURL(file)
    })
  }
}

