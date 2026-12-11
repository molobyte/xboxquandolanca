import { generateGameShareHtml } from '../vite-og-plugin.js';

export default async function handler(req, res) {
  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (req.query?.id ?? urlObj.searchParams.get('id') ?? '').trim();
    const page = (req.query?.page ?? urlObj.searchParams.get('page') ?? '').trim();
    const host = req.headers?.['x-forwarded-host'] || req.headers?.host || 'xbox.paganini.dev';
    const proto = req.headers?.['x-forwarded-proto'] || 'https';
    const html = await generateGameShareHtml({ id, page }, `${proto}://${host}`);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');
    res.end(html);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(err?.message || 'Erro interno');
  }
}
