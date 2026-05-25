import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AkunTrack',
    short_name: 'AkunTrack',
    description: 'Manajemen akun game',
    start_url: '/',
    display: 'standalone',        // ← ini yang bikin buka tanpa browser chrome
    background_color: '#0D0F14',
    theme_color: '#0D0F14',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}