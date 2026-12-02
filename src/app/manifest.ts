import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { id: '/', name: 'EduSelect — Student planning', short_name: 'EduSelect', description: 'State admissions guides, study planning tools and your offline shortlist.', start_url: '/', scope: '/', display: 'standalone', background_color: '#ffffff', theme_color: '#1d4ed8', lang: 'en', icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
