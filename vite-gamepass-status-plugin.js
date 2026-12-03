// vite-gamepass-status-plugin.js
// Fornece o endpoint /api/gamepass-status com:
//  - datas oficiais de entrada/saída do Xbox Game Pass (BR)
//  - suporte a idioma Português (BR/PT): dublagem, legendas e interface
//  - tamanho máximo de download/instalação (bytes) via Emerald v2

const CACHE_TTL_MS = 15 * 60 * 1000;
const statusCache = new Map();

const BIGID_RE = /^[A-Z0-9]{12}$/i;

const GAME_PASS_TIERS = {
  CFQ7TTC0KHS0: 'Ultimate',
  CFQ7TTC0K6L8: 'Console',
  CFQ7TTC0KGQ8: 'PC',
  CFQ7TTC0P85B: 'Premium',
  CFQ7TTC0K5DJ: 'Essential',
};

const REQUEST_HEADERS = {
  'Content-Type': 'application/json',
  Accept: 'application/json',
  'ms-cv': 'portal.1',
  'calling-app-name': 'XboxWeb',
  'calling-app-version': '1.0',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

function parseIsoDate(value) {
  if (!value || typeof value !== 'string') return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

function isPlaceholderDate(d) {
  if (!d) return false;
  const year = d.getUTCFullYear();
  return year < 1900 || year >= 2099;
}

function parseValidDate(value) {
  const d = parseIsoDate(value);
  if (!d || isPlaceholderDate(d)) return null;
  return d;
}

/**
 * Analisa o objeto retornado por catalog.gamepass.com (MobileLowAmber0 ou RemoteHighSapphire0)
 * e determina se o jogo está chegando ao Game Pass ou saindo do Game Pass.
 */
export function resolveGamePassStatusFromProduct(product, nowMs = Date.now()) {
  if (!product || typeof product !== 'object') return null;

  const passMap = product.PassMetadataByPassProductId || product.passDataByProductId;
  if (!passMap || typeof passMap !== 'object') return null;

  const entries = [];
  for (const [passId, meta] of Object.entries(passMap)) {
    const key = passId.toUpperCase();
    if (!GAME_PASS_TIERS[key] || !meta || typeof meta !== 'object') continue;

    const entryRaw = parseIsoDate(meta.EntryDateUTC ?? meta.entryDateUtc);
    const exitRaw = parseIsoDate(meta.ExitDateUTC ?? meta.exitDateUtc);

    entries.push({
      tier: GAME_PASS_TIERS[key],
      entryDate: entryRaw && !isPlaceholderDate(entryRaw) ? entryRaw : null,
      entryIsPlaceholder: Boolean(entryRaw && isPlaceholderDate(entryRaw)),
      exitDate: exitRaw && !isPlaceholderDate(exitRaw) ? exitRaw : null,
    });
  }

  if (!entries.length) return null;

  // Entradas atualmente ativas no Game Pass (já entraram e ainda não saíram)
  const activeEntries = entries.filter((e) => {
    const hasEntered = !e.entryIsPlaceholder && (!e.entryDate || e.entryDate.getTime() <= nowMs);
    const hasExited = Boolean(e.exitDate && e.exitDate.getTime() <= nowMs);
    return hasEntered && !hasExited;
  });

  // 1) Se está ativo em algum plano e todos os planos ativos têm data futura de saída -> SAINDO DO GAME PASS
  if (activeEntries.length > 0) {
    const allActiveLeaving = activeEntries.every(
      (e) => e.exitDate && e.exitDate.getTime() > nowMs
    );
    if (allActiveLeaving) {
      const sortedExits = activeEntries
        .map((e) => e.exitDate)
        .sort((a, b) => b.getTime() - a.getTime());
      return {
        status: 'leaving',
        date: sortedExits[0].toISOString(),
        tba: false,
        tiers: [...new Set(activeEntries.map((e) => e.tier))],
      };
    }
    return null;
  }

  // 2) Se não está ativo ainda, verifica se há entrada futura ou anunciada (TBA) -> CHEGANDO AO GAME PASS
  const futureEntries = entries.filter(
    (e) => (e.entryDate && e.entryDate.getTime() > nowMs) || e.entryIsPlaceholder
  );

  if (futureEntries.length > 0) {
    const dated = futureEntries
      .filter((e) => e.entryDate && e.entryDate.getTime() > nowMs)
      .map((e) => e.entryDate)
      .sort((a, b) => a.getTime() - b.getTime());

    let chosenDate = dated[0] || null;
    if (!chosenDate) {
      const topCandidates = [
        product.ConsoleComingSoonDate ?? product.consoleComingSoonDate,
        product.PCComingSoonDate ?? product.pcComingSoonDate,
        product.GamePassStandardComingSoonDate ?? product.gamePassStandardComingSoonDate,
      ]
        .map(parseValidDate)
        .filter((d) => d && d.getTime() > nowMs)
        .sort((a, b) => a.getTime() - b.getTime());
      chosenDate = topCandidates[0] || null;
    }

    return {
      status: 'coming',
      date: chosenDate ? chosenDate.toISOString() : null,
      tba: !chosenDate,
      tiers: [...new Set(futureEntries.map((e) => e.tier))],
    };
  }

  return null;
}

/**
 * Extrai a data de entrada mais antiga válida no Xbox Game Pass (para filtrar janelas
 * internas de desconto de 30/90/365 dias de assinantes).
 */
export function resolveGamePassEntryDate(product) {
  if (!product || typeof product !== 'object') return null;
  const passMap = product.PassMetadataByPassProductId || product.passDataByProductId;
  if (!passMap || typeof passMap !== 'object') return null;

  const dates = [];
  for (const [passId, meta] of Object.entries(passMap)) {
    const key = passId.toUpperCase();
    if (!GAME_PASS_TIERS[key] || !meta || typeof meta !== 'object') continue;
    const d = parseValidDate(meta.EntryDateUTC ?? meta.entryDateUtc);
    if (d) dates.push(d);
  }
  if (!dates.length) return null;
  dates.sort((a, b) => a.getTime() - b.getTime());
  return dates[0].toISOString();
}

/**
 * Extrai suporte a Português (BR, com fallback para PT-PT) de LanguageSupport (RemoteHighSapphire0).
 * Valores da Microsoft: 1 = suportado, 2 = não suportado, 0 = N/A.
 * Retorna null quando a publicadora não preencheu a tabela de idiomas na loja.
 */
export function resolvePortugueseSupport(product) {
  const ls = product?.LanguageSupport;
  if (!ls || typeof ls !== 'object') return null;
  const localeKeys = Object.keys(ls);
  if (localeKeys.length === 0) return null;

  const findLocale = (target) => {
    const matchKey = localeKeys.find((k) => k.toLowerCase() === target);
    return matchKey ? ls[matchKey] : null;
  };

  const parseEntry = (entry, locale) => {
    if (!entry || typeof entry !== 'object') return null;
    const audio = entry.GamePlayAudioLanguageSupport === 1;
    const subtitles = entry.SubtitlesLanguageSupport === 1;
    const iface = entry.InterfaceLanguageSupport === 1;
    if (!audio && !subtitles && !iface) return null;
    return {
      locale,
      audio,
      subtitles,
      interface: iface,
      none: false,
    };
  };

  const br = parseEntry(findLocale('pt-br'), 'pt-BR');
  if (br) return br;

  const pt = parseEntry(findLocale('pt-pt'), 'pt-PT');
  if (pt) return pt;

  return {
    locale: 'pt-BR',
    audio: false,
    subtitles: false,
    interface: false,
    none: true,
  };
}

async function fetchEmeraldInstallSize(id, signal) {
  if (!id) return null;
  try {
    const res = await fetch(
      `https://emerald.xboxservices.com/xboxcomfd/productdetails/${encodeURIComponent(id)}?locale=pt-BR`,
      {
        headers: {
          'x-ms-api-version': '2.0',
          'ms-cv': 'portal.1',
          Accept: 'application/json',
          'User-Agent': REQUEST_HEADERS['User-Agent'],
        },
        signal,
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const size = data?.productSummaries?.[0]?.maxInstallSize;
    return typeof size === 'number' && size > 0 ? size : null;
  } catch {
    return null;
  }
}

function getCachedStatus(cacheKey) {
  const entry = statusCache.get(cacheKey);
  if (!entry) return undefined;
  if (Date.now() - entry.at > CACHE_TTL_MS) {
    statusCache.delete(cacheKey);
    return undefined;
  }
  return entry.data;
}

function setCachedStatus(cacheKey, data) {
  if (statusCache.size > 500) {
    const oldestKey = statusCache.keys().next().value;
    if (oldestKey) statusCache.delete(oldestKey);
  }
  statusCache.set(cacheKey, { data, at: Date.now() });
}

export async function fetchGamePassStatus(ids = []) {
  const normalized = [
    ...new Set(
      (Array.isArray(ids) ? ids : [ids])
        .map((id) => String(id || '').trim().toUpperCase())
        .filter((id) => BIGID_RE.test(id))
    ),
  ].slice(0, 8);

  if (!normalized.length) return null;

  const cacheKey = normalized.join(',');
  const cached = getCachedStatus(cacheKey);
  if (cached !== undefined) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const [catalogJson, downloadSizeBytes] = await Promise.all([
      fetch(
        'https://catalog.gamepass.com/products?market=BR&language=pt-br&hydration=RemoteHighSapphire0',
        {
          method: 'POST',
          headers: REQUEST_HEADERS,
          body: JSON.stringify({ Products: normalized }),
          signal: controller.signal,
        }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchEmeraldInstallSize(normalized[0], controller.signal),
    ]);

    const products = catalogJson?.Products || {};

    let gpStatus = null;
    let gpEntryDate = null;
    let ptSupport = null;

    // Prioriza o ID principal; recorre a bundles se o principal não tiver o dado
    for (const id of normalized) {
      const prod = products[id];
      if (!prod) continue;
      if (!gpStatus) {
        const candidateGp = resolveGamePassStatusFromProduct(prod);
        if (candidateGp) gpStatus = candidateGp;
      }
      if (!gpEntryDate) {
        const candidateEntry = resolveGamePassEntryDate(prod);
        if (candidateEntry) gpEntryDate = candidateEntry;
      }
      if (!ptSupport) {
        const candidatePt = resolvePortugueseSupport(prod);
        if (candidatePt) ptSupport = candidatePt;
      }
      if (gpStatus && gpEntryDate && ptSupport) break;
    }

    const resolved =
      gpStatus || gpEntryDate || ptSupport || downloadSizeBytes
        ? {
            status: gpStatus?.status ?? null,
            date: gpStatus?.date ?? null,
            tba: gpStatus?.tba ?? false,
            tiers: gpStatus?.tiers ?? [],
            entryDate: gpEntryDate,
            ptSupport,
            downloadSizeBytes: downloadSizeBytes ?? null,
          }
        : null;

    setCachedStatus(cacheKey, resolved);
    return resolved;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function handleGamePassStatusMiddleware(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (urlObj.searchParams.get('id') || '').trim();
    const bundleIdsRaw = (urlObj.searchParams.get('bundleIds') || '').trim();
    const ids = [id, ...bundleIdsRaw.split(',').filter(Boolean)].filter(Boolean);

    if (!ids.length) {
      res.statusCode = 400;
      res.end(JSON.stringify({ success: false, error: 'Parâmetro id é obrigatório' }));
      return;
    }

    const data = await fetchGamePassStatus(ids);
    res.statusCode = 200;
    res.end(JSON.stringify({ success: true, data }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ success: false, error: err?.message || 'Erro interno' }));
  }
}

export function gamePassStatusPlugin() {
  return {
    name: 'xbox-gamepass-status',
    configureServer(server) {
      server.middlewares.use('/api/gamepass-status', handleGamePassStatusMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/gamepass-status', handleGamePassStatusMiddleware);
    },
  };
}
