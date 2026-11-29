import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'I.E.P. Cayros - Sistema y Portal Institucional',
    short_name: 'I.E.P. Cayros',
    description: 'Portal educativo y sistema de gestión académica de I.E.P. Cayros - Chincha',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#73C2FB', // Celeste institucional del escudo
    icons: [
      {
        src: '/android-chrome-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}