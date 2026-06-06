/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_API_MEDIA_URL: string;
  // tambahkan env variable lain di bawah ini jika ada
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}