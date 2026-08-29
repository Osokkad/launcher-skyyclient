import type { NewsItem } from '../../src/types'

// ============================================================
// NEWS SOURCE
//
// This is where news content is loaded from. By default it
// returns bundled mock data. To manage news from your own source,
// replace `getNewsFromSource` below with a call to your API or
// file server (e.g. fetch('https://your-api.com/news.json')).
//
// The expected JSON shape is an array of NewsItem:
// { id, title, description, image, date, category }
// ============================================================

const mockNews: NewsItem[] = [
  {
    id: 'news-fix-update',
    title: 'v1.0.7 — Arreglado el aviso de actualizaciones',
    description:
      'Corregimos un error que impedía que apareciera el banner de "Nueva versión disponible". A partir de v1.0.7 el launcher te avisa correctamente cuando hay una actualización y la instala con un click. ¡Esta es la última vez que vas a tener que actualizar a mano!',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-rpc2',
    title: 'v1.0.6 — Rich Presence renovado',
    description:
      '¡Mejoramos el Discord Rich Presence! Ahora tu perfil muestra una tarjeta más bonita con dos botones clicables: uno para unirse a nuestra comunidad de Discord y otro para descargar el launcher. Tus amigos pueden entrar al servidor con un solo click desde tu perfil. Además, íconos, tiempo transcurrido y un diseño mucho más elegante.',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-autoupdate',
    title: 'v1.0.5 — Actualizaciones automáticas activadas',
    description:
      '¡Ahora sí! A partir de esta versión, el launcher se actualiza solo: cuando publiquemos una nueva versión te va a avisar y la instala sin que tengas que descargar nada a mano. Esta es la última vez que necesitás instalar manualmente. Incluye el arreglo de Minecraft 1.21+, Discord Rich Presence y todas las mejoras.',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-121',
    title: 'v1.0.4 — Arreglada la instalación de 1.21+',
    description:
      'Corregimos un problema que impedía instalar y jugar Minecraft 1.19 en adelante (incluyendo 1.21). Ahora las librerías nativas se descargan y configuran correctamente según tu sistema. Si tenías una versión 1.21+ que no arrancaba, actualizá y volvé a instalarla: se repara sola.',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-rpc',
    title: 'Discord Rich Presence en v1.0.3',
    description:
      '¡Ahora tus amigos pueden ver que estás usando SKYY CLIENT directamente en tu perfil de Discord! Cuando abrís el launcher aparece "Jugando SKYY CLIENT", y cuando lanzás Minecraft se muestra la versión que estás jugando en tiempo real. Actualizá para lucir tu launcher favorito.',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-0',
    title: 'Lanzamos la versión 1.0.2 de SkyyClient',
    description:
      '¡Ya está aquí! v1.0.2 trae el sobrevuelo cósmico en 3D, soporte completo para OptiFine con scraping automático de versiones, pantalla de cierre animada, Discord OAuth para todos, auto-update en segundo plano, protección bytecode V8 del código, instalador NSIS personalizado con tema violeta, acceso rápido a la carpeta .skyyclient, y mejoras de seguridad. El launcher ahora se actualiza automáticamente cuando publiquemos nuevas versiones en GitHub. ¡Descargá el instalador ahora y disfruta de la experiencia más rápida y elegante!',
    image: '',
    date: '2026-08-29',
    category: 'Actualización',
  },
  {
    id: 'news-1',
    title: 'SKYY CLIENT v1.0',
    description:
      'Nueva versión del launcher con interfaz rediseñada, soporte para Fabric, gestor de Java y sistema de perfiles.',
    image: '',
    date: '2026-08-27',
    category: 'Actualización',
  },
  {
    id: 'news-2',
    title: 'Minecraft 1.21 disponible',
    description:
      'La versión 1.21 ya está disponible para instalar desde la pestaña VERSIONES. Incluye el nuevo trial chamber y mejoras de rendimiento.',
    image: '',
    date: '2026-08-20',
    category: 'Minecraft',
  },
  {
    id: 'news-3',
    title: 'Nuevo sistema de perfiles',
    description:
      'Crea perfiles independientes con distinta RAM, mods y versiones. Ideal para separar tu mundo vanilla de tu mundo con mods.',
    image: '',
    date: '2026-08-15',
    category: 'Función',
  },
  {
    id: 'news-4',
    title: 'Soporte para Fabric',
    description:
      'SKYY CLIENT ahora instala Fabric de forma automática para las versiones compatibles. Más mod loaders en camino.',
    image: '',
    date: '2026-08-10',
    category: 'Función',
  },
  {
    id: 'news-5',
    title: 'Java Manager integrado',
    description:
      'Detecta automáticamente tu instalación de Java y te permite cambiar de versión por perfil desde AJUSTES.',
    image: '',
    date: '2026-08-05',
    category: 'Noticia',
  },
]

export async function getNews(): Promise<NewsItem[]> {
  return getNewsFromSource().catch(() => mockNews)
}

async function getNewsFromSource(): Promise<NewsItem[]> {
  // ------------------------------------------------
  // CONFIGURA AQUÍ TU FUENTE DE NOTICIAS
  //
  // Por defecto se devuelven los datos mock.
  // Sustituye la URL por tu endpoint cuando quieras
  // gestionar noticias de forma remota.
  // ------------------------------------------------
  const sourceUrl = process.env.SKYY_NEWS_URL
  if (!sourceUrl) return mockNews

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)
  try {
    const res = await fetch(sourceUrl, {
      signal: controller.signal,
      headers: { 'user-agent': 'skyy-client/1.0' },
    })
    clearTimeout(timeout)
    if (!res.ok) return mockNews
    const data = (await res.json()) as NewsItem[]
    return Array.isArray(data) ? data : mockNews
  } catch {
    return mockNews
  }
}
