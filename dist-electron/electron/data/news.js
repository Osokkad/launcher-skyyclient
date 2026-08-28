"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNews = getNews;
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
const mockNews = [
    {
        id: 'news-1',
        title: 'SKYY CLIENT v1.0',
        description: 'Nueva versión del launcher con interfaz rediseñada, soporte para Fabric, gestor de Java y sistema de perfiles.',
        image: '',
        date: '2026-08-27',
        category: 'Actualización',
    },
    {
        id: 'news-2',
        title: 'Minecraft 1.21 disponible',
        description: 'La versión 1.21 ya está disponible para instalar desde la pestaña VERSIONES. Incluye el nuevo trial chamber y mejoras de rendimiento.',
        image: '',
        date: '2026-08-20',
        category: 'Minecraft',
    },
    {
        id: 'news-3',
        title: 'Nuevo sistema de perfiles',
        description: 'Crea perfiles independientes con distinta RAM, mods y versiones. Ideal para separar tu mundo vanilla de tu mundo con mods.',
        image: '',
        date: '2026-08-15',
        category: 'Función',
    },
    {
        id: 'news-4',
        title: 'Soporte para Fabric',
        description: 'SKYY CLIENT ahora instala Fabric de forma automática para las versiones compatibles. Más mod loaders en camino.',
        image: '',
        date: '2026-08-10',
        category: 'Función',
    },
    {
        id: 'news-5',
        title: 'Java Manager integrado',
        description: 'Detecta automáticamente tu instalación de Java y te permite cambiar de versión por perfil desde AJUSTES.',
        image: '',
        date: '2026-08-05',
        category: 'Noticia',
    },
];
async function getNews() {
    return getNewsFromSource().catch(() => mockNews);
}
async function getNewsFromSource() {
    // ------------------------------------------------
    // CONFIGURA AQUÍ TU FUENTE DE NOTICIAS
    //
    // Por defecto se devuelven los datos mock.
    // Sustituye la URL por tu endpoint cuando quieras
    // gestionar noticias de forma remota.
    // ------------------------------------------------
    const sourceUrl = process.env.SKYY_NEWS_URL;
    if (!sourceUrl)
        return mockNews;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    try {
        const res = await fetch(sourceUrl, {
            signal: controller.signal,
            headers: { 'user-agent': 'skyy-client/1.0' },
        });
        clearTimeout(timeout);
        if (!res.ok)
            return mockNews;
        const data = (await res.json());
        return Array.isArray(data) ? data : mockNews;
    }
    catch {
        return mockNews;
    }
}
