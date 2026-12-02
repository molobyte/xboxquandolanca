import { fetchGamePassStatus } from '../vite-gamepass-status-plugin.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (req.query?.id ?? urlObj.searchParams.get('id') ?? '').trim();
    const bundleIdsRaw = (
      req.query?.bundleIds ??
      urlObj.searchParams.get('bundleIds') ??
      ''
    ).trim();
    const ids = [id, ...bundleIdsRaw.split(',').filter(Boolean)].filter(Boolean);

    if (!ids.length) {
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, error: 'Parâmetro id é obrigatório' }));
      return;
    }

    const data = await fetchGamePassStatus(ids);
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    res.statusCode = 200;
    res.end(JSON.stringify({ success: true, data }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ success: false, error: err?.message || 'Erro interno' }));
  }
}
