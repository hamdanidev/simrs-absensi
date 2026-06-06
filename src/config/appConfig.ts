/**
 * App Configuration Management
 * Memastikan semua environment variable dibaca dengan aman dan memiliki fallback value.
 */

export const APP_CONFIG = {
  // Mengambil URL API dari .env, jika tidak ada gunakan fallback ke localhost
  BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  MEDIA_URL: import.meta.env.VITE_API_MEDIA_URL,
  // Anda bisa menambahkan konfigurasi global lainnya di sini di masa depan
  APP_NAME: 'Siger Medik 2.1',
  VERSION: '__APP_VERSION__', // Akan diisi otomatis oleh Vite build config Anda
  TIMEOUT_MS: 15000, 
};