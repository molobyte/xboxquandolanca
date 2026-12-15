// vite-portal-feed-plugin.js
// Fornece o endpoint /api/portal-feed com listas oficiais ao vivo da Microsoft Store e Xbox Game Pass (BR).

const CACHE_TTL_MS = 15 * 60 * 1000;
let cachedFeed = null;
let cachedAt = 0;
let inflightFeedPromise = null;

const SIGLS = {
  comingSoonGp: '095bda36-f5cd-43f2-9ee1-0a72f371fb96',
  recentGp: 'f13cf6b4-57e6-4459-89df-6aec18cf0538',
  leavingSoonGp: '393f05bf-e596-4ef6-9487-6d4fa0eab987',
};

const REQUEST_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json',
};

const UPCOMING_FILTERS_B64 = Buffer.from(
  JSON.stringify({
    orderby: { id: 'orderby', choices: [{ id: 'ReleaseDate desc' }] },
  })
).toString('base64');

async function fetchJsonWithTimeout(url, headers = {}, options = {}) {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 7000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers: { ...REQUEST_HEADERS, ...headers },
      ...(options.body ? { body: options.body } : {}),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSiglIds(siglId, limit = 16) {
  const url = `https://catalog.gamepass.com/sigls/v2?id=${siglId}&language=pt-br&market=BR`;
  const data = await fetchJsonWithTimeout(url);
  if (!Array.isArray(data)) return [];
  return data
    .slice(1)
    .map((item) => item?.id)
    .filter((id) => typeof id === 'string' && /^[A-Z0-9]{12}$/i.test(id))
    .slice(0, limit);
}

async function fetchTrendingStoreIds(limit = 32) {
  const url = 'https://emerald.xboxservices.com/xboxcomfd/browse?locale=pt-BR';
  const data = await fetchJsonWithTimeout(url, {
    'x-ms-api-version': '1.0',
    'ms-cv': 'portal.1',
  });
  const channel = Object.values(data?.channels || {})[0];
  const products = channel?.products || [];
  return products
    .map((p) => p?.productId)
    .filter((id) => typeof id === 'string' && /^[A-Z0-9]{12}$/i.test(id))
    .slice(0, limit);
}

function buildBrowseSkipToken(skipCount) {
  if (!skipCount || skipCount <= 0) return undefined;
  return Buffer.from(
    JSON.stringify({
      HasMore: true,
      SkipCount: skipCount,
      TotalCount: 20000,
      PreviousPageProductIds: [],
    })
  ).toString('base64');
}

async function fetchUpcomingBrowsePage(skipCount, timeoutMs = 3500) {
  const encodedCT = buildBrowseSkipToken(skipCount);
  const body = JSON.stringify({
    Filters: UPCOMING_FILTERS_B64,
    ReturnFilters: false,
    ChannelKeyToBeUsedInResponse: 'BROWSE_CHANNELID=_FILTERS=ORDERBY=RELEASEDATE DESC',
    ChannelId: '',
    ...(encodedCT ? { EncodedCT: encodedCT } : {}),
  });

  return fetchJsonWithTimeout(
    'https://emerald.xboxservices.com/xboxcomfd/browse?locale=pt-BR',
    {
      'x-ms-api-version': '1.1',
      'ms-cv': 'portal.1',
      'Content-Type': 'application/json',
    },
    { method: 'POST', body, timeoutMs }
  );
}

/**
 * Busca TODOS os próximos lançamentos da Microsoft Store BR.
 * Como a API browse ordena por ReleaseDate DESC (datas mais distantes primeiro,
 * ex. 2027 -> próximos meses -> esta semana -> já lançados), buscamos páginas em
 * ondas paralelas via SkipCount até cruzar a fronteira de jogos já lançados — evitando
 * cortar os lançamentos iminentes (próximos dias / esta semana).
 */
async function fetchUpcomingStoreIds(maxIds = 220) {
  const nowMs = Date.now();
  const cutoffMs = nowMs - 24 * 60 * 60 * 1000;
  const pageStep = 22;
  const wave1Skips = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => i * pageStep);
  const wave2Skips = [10, 11, 12, 13, 14].map((i) => i * pageStep);

  const seen = new Set();
  const datedEntries = [];
  const tbaIds = [];

  const processWave = (pages) => {
    let hitPastBoundary = false;

    for (const data of pages) {
      if (!data) continue;
      const channel = Object.values(data.channels || {})[0];
      const products = channel?.products || [];
      if (!products.length) {
        hitPastBoundary = true;
        continue;
      }

      const summaries = Array.isArray(data.productSummaries)
        ? data.productSummaries
        : Object.values(data.productSummaries || {});

      const summaryById = new Map();
      let futureCount = 0;
      let pastCount = 0;

      for (const s of summaries) {
        if (s?.productId) summaryById.set(String(s.productId).toUpperCase(), s);
        if (!s?.releaseDate) continue;
        const d = new Date(s.releaseDate);
        const ts = d.getTime();
        if (Number.isNaN(ts) || d.getUTCFullYear() < 1900 || d.getUTCFullYear() >= 2099) continue;
        if (ts > nowMs) futureCount++;
        else if (ts < cutoffMs) pastCount++;
      }

      // Página já está majoritariamente no passado e sem futuros: marca fronteira
      const isPurePastPage = futureCount === 0 && pastCount >= 10;
      if (isPurePastPage) {
        hitPastBoundary = true;
        continue;
      }

      for (const p of products) {
        const id = p?.productId;
        if (typeof id !== 'string' || !/^[A-Z0-9]{12}$/i.test(id)) continue;
        const upper = id.toUpperCase();
        if (seen.has(upper)) continue;

        const s = summaryById.get(upper);
        if (s?.releaseDate) {
          const d = new Date(s.releaseDate);
          const ts = d.getTime();
          const isValidYear = !Number.isNaN(ts) && d.getUTCFullYear() >= 1900 && d.getUTCFullYear() < 2099;
          if (isValidYear) {
            if (ts < cutoffMs) continue;
            seen.add(upper);
            datedEntries.push({ id: upper, ts });
            continue;
          }
        }

        // Mantém títulos TBA apenas enquanto ainda estamos na faixa futura (antes da fronteira de lançados)
        if (!hitPastBoundary) {
          seen.add(upper);
          tbaIds.push(upper);
        }
      }

      if (pastCount > 0 && futureCount === 0) {
        hitPastBoundary = true;
      }
    }

    return hitPastBoundary;
  };

  const startedAt = Date.now();
  const wave1 = await Promise.all(wave1Skips.map((skip) => fetchUpcomingBrowsePage(skip, 3500)));
  const reachedPast = processWave(wave1);

  // Caso haja mais de ~200 futuros/TBAs (ex. pós-showcases), busca uma 2ª onda paralela
  if (!reachedPast && Date.now() - startedAt < 4000) {
    const wave2 = await Promise.all(wave2Skips.map((skip) => fetchUpcomingBrowsePage(skip, 3000)));
    processWave(wave2);
  }

  // Ordena datados do mais próximo para o mais distante (para priorizar "Esta semana" no First Paint)
  datedEntries.sort((a, b) => a.ts - b.ts);
  const sortedDatedIds = datedEntries.map((e) => e.id);
  const remainingSlots = Math.max(0, maxIds - sortedDatedIds.length);

  return [...sortedDatedIds, ...tbaIds.slice(0, remainingSlots)];
}

async function refreshPortalFeed() {
  if (inflightFeedPromise) return inflightFeedPromise;

  inflightFeedPromise = (async () => {
    try {
      const [comingSoonGp, recentGp, leavingSoonGp, trending, upcomingStore] = await Promise.all([
        fetchSiglIds(SIGLS.comingSoonGp, 16),
        fetchSiglIds(SIGLS.recentGp, 16),
        fetchSiglIds(SIGLS.leavingSoonGp, 12),
        fetchTrendingStoreIds(36),
        fetchUpcomingStoreIds(220),
      ]);

      const payload = {
        comingSoonGp,
        recentGp,
        leavingSoonGp,
        trending,
        upcomingStore,
        fetchedAt: new Date().toISOString(),
      };

      if (comingSoonGp.length || recentGp.length || trending.length || upcomingStore.length) {
        cachedFeed = payload;
        cachedAt = Date.now();
      }

      return cachedFeed || payload;
    } finally {
      inflightFeedPromise = null;
    }
  })();

  return inflightFeedPromise;
}

export async function fetchPortalFeed() {
  const now = Date.now();
  if (cachedFeed) {
    if (now - cachedAt >= CACHE_TTL_MS) {
      // Stale-while-revalidate em memória: entrega imediato e atualiza em background
      refreshPortalFeed().catch(() => {});
    }
    return cachedFeed;
  }

  return refreshPortalFeed();
}

async function handlePortalFeedMiddleware(_req, res) {
  try {
    const data = await fetchPortalFeed();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify({ success: true, data }));
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.end(JSON.stringify({ success: false, error: err?.message || 'Erro interno' }));
  }
}

export function portalFeedPlugin() {
  return {
    name: 'xbox-portal-feed',
    configureServer(server) {
      server.middlewares.use('/api/portal-feed', handlePortalFeedMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/portal-feed', handlePortalFeedMiddleware);
    },
  };
}
