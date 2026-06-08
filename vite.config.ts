import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default ({ mode }: { mode: string }) => {
  process.env = { ...process.env, ...loadEnv(mode, process.cwd()) };

  return defineConfig({
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'maskable-icon.png', 'splash-screen.png'],
        manifest: {
          name: 'RSUDAM - ABSENSI PEGAWAI',
          short_name: 'RSUDAM - ABSENSI',
          description: 'Sistem Informasi Absensi Pegawai RSUDAM',
          theme_color: '#0288d1',       // Warna tema status bar ponsel
          background_color: '#f8f9fa',  // Warna latar belakang Splash Screen bawaan OS
          display: 'standalone',
          orientation: 'portrait',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png'
            },
            {
              src: 'maskable-icon.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable'
            }
          ]
        }
      })
    ],
    define: {
      // Memperbaiki error crypto saat build
      'global': {},
    }
  });
};