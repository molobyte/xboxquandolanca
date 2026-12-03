const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

function reviveStatus(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const parsedDate = raw.date ? new Date(raw.date) : null;
  const validDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null;
  const parsedEntry = raw.entryDate ? new Date(raw.entryDate) : null;
  const validEntryDate = parsedEntry && !Number.isNaN(parsedEntry.getTime()) ? parsedEntry : null;
  const status = raw.status || null;
  const ptSupport = raw.ptSupport || null;
  const downloadSizeBytes =
    typeof raw.downloadSizeBytes === 'number' && raw.downloadSizeBytes > 0
      ? raw.downloadSizeBytes
      : null;

  if (!status && !validEntryDate && !ptSupport && !downloadSizeBytes) return null;

  return {
    status, // 'coming' | 'leaving' | null
    date: validDate,
    tba: Boolean(raw.tba || !validDate),
    tiers: Array.isArray(raw.tiers) ? raw.tiers : [],
    entryDate: validEntryDate,
    ptSupport,
    downloadSizeBytes,
  };
}

/**
 * Consulta /api/gamepass-status para obter:
 *  - status de entrada/saída do Game Pass (entryDateUtc / exitDateUtc)
 *  - suporte a idioma Português (dublagem, legendas, interface)
 *  - tamanho aproximado de download/instalação (em bytes)
 */
export async function getGamePassStatus(id, bundleIds = [], signal) {
  const mainId = String(id || '').trim().toUpperCase();
  if (!mainId) return null;

  const extras = (bundleIds || [])
    .map((b) => String(b || '').trim().toUpperCase())
    .filter((b) => b && b !== mainId)
    .slice(0, 6);

  const cacheKey = [mainId, ...extras].join(',');
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const params = new URLSearchParams({ id: mainId });
    if (extras.length > 0) {
      params.set('bundleIds', extras.join(','));
    }

    const res = await fetch(`/api/gamepass-status?${params.toString()}`, { signal });
    if (!res.ok) return null;

    const json = await res.json();
    const data = json?.success ? reviveStatus(json.data) : null;
    cache.set(cacheKey, { data, at: Date.now() });
    return data;
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return null;
  }
}
