import { generateOgImagePng } from '../vite-og-plugin.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (req.query?.id ?? urlObj.searchParams.get('id') ?? '').trim();
    const page = (req.query?.page ?? urlObj.searchParams.get('page') ?? '').trim();
    const png = await generateOgImagePng({ id, page });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    res.end(png);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, error: err?.message || 'Erro ao gerar imagem OG' }));
  }
}
