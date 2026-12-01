import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const STORAGE_BUCKETS = {
  LOGOS: 'restaurant-logos',
  MENU_IMAGES: 'menu-images',
  MEDIA: 'restaurant-media',
};

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB limit matching migration 0003

export const compressImageToDataUrl = (file, maxDim = 720) =>
  new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('No image file selected.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image file contents.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

const validateImageFile = (file) => {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, or WEBP image file.');
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image exceeds 5MB limit. Please choose a smaller file.');
  }
};

export const storageService = {
  BUCKETS: STORAGE_BUCKETS,

  compressImageToDataUrl,

  uploadImage: async ({ file, bucket, restaurantId, prefix = 'asset' }) => {
    validateImageFile(file);

    if (isSupabaseConfigured && supabase && restaurantId) {
      const rawExt = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const ext = ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(rawExt) ? rawExt : 'jpg';
      // Multi-tenant folder prefix `<restaurantId>/...` enforced by RLS policy 0003
      const filePath = `${restaurantId}/${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (uploadError) {
        throw new Error(uploadError.message || 'Failed to upload image to Supabase Storage.');
      }

      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
      return {
        url: urlData.publicUrl,
        path: filePath,
        storage: 'supabase',
      };
    }

    // Demo fallback: local resized DataURL
    const dataUrl = await compressImageToDataUrl(file);
    return {
      url: dataUrl,
      path: null,
      storage: 'demo-local',
    };
  },

  uploadFoodImage: (file, restaurantId) =>
    storageService.uploadImage({
      file,
      bucket: STORAGE_BUCKETS.MENU_IMAGES,
      restaurantId,
      prefix: 'menu',
    }),

  uploadRestaurantLogo: (file, restaurantId) =>
    storageService.uploadImage({
      file,
      bucket: STORAGE_BUCKETS.LOGOS,
      restaurantId,
      prefix: 'logo',
    }),

  removeMedia: async (bucket, path) => {
    if (!isSupabaseConfigured || !supabase || !path) return;
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) {
      throw new Error(error.message || 'Failed deleting media asset.');
    }
  },
};
