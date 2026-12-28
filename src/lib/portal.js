import { getGamesByIds, resolveMissingReleaseDates } from './xbox.js';

const PORTAL_CACHE_TTL_MS = 5 * 60 * 1000;
const PORTAL_STORAGE_TTL_MS = 30 * 60 * 1000;
const PORTAL_STORAGE_KEY = 'xbox_quando_lanca_portal_v4';
let cachedPortal = null;
let cachedAt = 0;

const RECENT_STORAGE_KEY = 'xbox_quando_lanca_recent_v1';

const FALLBACK_FEED = {
  comingSoonGp: [
    '9NW6JK0ZC9J6',
    '9PMN4DGRT1LN',
    '9NFW93G1GFXG',
    '9N40DK5N4LD4',
    '9P8XK6X57GBF',
    '9NL8MF491NRZ',
  ],
  trending: [
    '9P3H4968GRSM',
    '9P36PB4N42GW',
    '9N431PX143P8',
    '9N4PT8HGCDHQ',
    'BX3M8L83BBRW',
    '9NWWL1CBWFCG',
    '9P1S707BPW6W',
    '9NJ6F163VF8C',
  ],
  recentGp: [],
  leavingSoonGp: [],
  upcomingStore: [],
  storeDeals: [],
  cloudGamingIds: [],
};

function isPureUpgrade(title = '') {
  return /^(?:upgrade\b|pacote\s+de\s+upgrade\b)/i.test(title.trim()) ||
    /\bupgrade(?:\s+edition|\s+pack)?$/i.test(title.replace(/\s*\([^)]+\)\s*$/, '').trim());
}

function baseTitleKey(title = '') {
  return title
    .toLowerCase()
    .replace(/[®™©]/g, '')
    .replace(/\s*\((windows|pc|xbox[^)]*)\)/gi, '')
    .replace(/^(?:pr[eé]-?venda|pre-order)\s+(?:de\s+|da\s+|do\s+)?/i, '')
    .replace(
      /^(?:(?:edi[cç][aã]o|edition|vers[aã]o|version|pacote|bundle|upgrade)\s+(?:padr[aã]o|standard|deluxe|digital\s+deluxe|digital\s+premium|premium(?:\s+plus)?|ultimate|gold|cofre|vault|collector'?s?|definitive|complete|especial|special)|(?:(?:digital\s+)?(?:padr[aã]o|standard|deluxe|premium(?:\s+plus)?|ultimate|gold|collector'?s?|definitive|complete)\s+(?:edition|edi[cç][aã]o|version|vers[aã]o|upgrade))|upgrade\s+(?:premium|deluxe|ultimate))\s+(?:de|da|do|of)\s+/i,
      ''
    )
    .replace(/\s*[-–—:]\s*(edi[cç][aã]o|edition|vers[aã]o|version|ultimate|deluxe|standard|padr[aã]o|cofre|vault|premium|gold|collector|definitive|pacote|bundle|windows|xbox|pc|digital|pre-?order|pr[eé]-?venda|scholar).*$/i, '')
    .replace(/\s+(?:digital\s+)?(?:standard|padr[aã]o|deluxe|premium(?:\s+plus)?|ultimate|gold|collector'?s?|definitive|complete|day\s+one|goty|scholar|pre-?order)\s+(?:edition|edi[cç][aã]o|version|vers[aã]o|upgrade)(?:\s+upgrade)?$/i, '')
    .replace(/\s+(?:edi[cç][aã]o|edition)\s+(?:padr[aã]o|standard|deluxe|premium(?:\s+plus)?|ultimate|definitive|complete|cofre|vault|digital(?:\s+deluxe|\s+premium)?)(?:\s+upgrade)?$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function editionRank(gameOrTitle = '') {
  const title = typeof gameOrTitle === 'string' ? gameOrTitle : gameOrTitle?.title || '';
  const t = title.toLowerCase();
  if (isPureUpgrade(t)) return 5;
  if (/\((windows|pc)\)/.test(t)) return 4;
  if (/(ultimate|deluxe|cofre|vault|premium|gold|collector|definitive|pacote|bundle)/.test(t)) return 3;
  if (/(standard|padrão)/.test(t)) return 1;
  return 0;
}

function isBetterPrimary(candidate, current) {
  const rankCand = editionRank(candidate);
  const rankCurr = editionRank(current);
  if (rankCand !== rankCurr) return rankCand < rankCurr;

  const candDated = !!(candidate.releaseDate && !candidate.releaseTba);
  const currDated = !!(current.releaseDate && !current.releaseTba);
  if (candDated !== currDated) return candDated;

  const candConsole = !(candidate.platforms?.length === 1 && candidate.platforms[0] === 'PC');
  const currConsole = !(current.platforms?.length === 1 && current.platforms[0] === 'PC');
  if (candConsole !== currConsole) return candConsole;

  return !current.price && !!candidate.price;
}

function mergeEditionInfo(primary, secondary) {
  const merged = {
    ...primary,
    inGamePass: !!(primary.inGamePass || secondary.inGamePass),
    playAnywhere: !!(primary.playAnywhere || secondary.playAnywhere),
    cloudGaming: !!(primary.cloudGaming || secondary.cloudGaming),
    rating: primary.rating || secondary.rating || null,
    cover: primary.cover || secondary.cover,
    hero: primary.hero || secondary.hero,
    cardHero: primary.cardHero || secondary.cardHero,
    publisher: primary.publisher || secondary.publisher,
  };

  const primDated = !!(primary.releaseDate && !primary.releaseTba);
  const secDated = !!(secondary.releaseDate && !secondary.releaseTba);

  if (!primDated && secDated) {
    merged.releaseDate = secondary.releaseDate;
    merged.releaseTba = false;
  } else if (primDated && secDated) {
    const pIso = primary.releaseDate.toISOString();
    const sIso = secondary.releaseDate.toISOString();
    if (pIso.slice(0, 10) === sIso.slice(0, 10) && pIso.endsWith('T00:00:00.000Z') && !sIso.endsWith('T00:00:00.000Z')) {
      merged.releaseDate = secondary.releaseDate;
    }
  }

  if (!merged.price && secondary.price && !isPureUpgrade(secondary.title)) {
    merged.price = secondary.price;
  }

  return merged;
}

function dedupeGames(list) {
  const byKey = new Map();
  const orderedKeys = [];
  for (const g of list) {
    if (!g?.id) continue;
    const key = baseTitleKey(g.title) || g.id;
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, g);
      orderedKeys.push(key);
    } else if (isBetterPrimary(g, existing)) {
      byKey.set(key, mergeEditionInfo(g, existing));
    } else {
      byKey.set(key, mergeEditionInfo(existing, g));
    }
  }
  return orderedKeys.map((k) => byKey.get(k));
}

function reviveGameDates(g) {
  if (!g) return g;
  return {
    ...g,
    releaseDate: g.releaseDate ? new Date(g.releaseDate) : null,
  };
}

export function getCachedPortalSnapshot() {
  if (cachedPortal) return cachedPortal;
  try {
    const raw = localStorage.getItem(PORTAL_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data || !parsed?.savedAt) return null;
    if (Date.now() - parsed.savedAt > PORTAL_STORAGE_TTL_MS) return null;
    const d = parsed.data;
    return {
      upcoming: (d.upcoming || []).map(reviveGameDates),
      datedUpcoming: (d.datedUpcoming || []).map(reviveGameDates),
      trending: (d.trending || []).map(reviveGameDates),
      comingSoonGp: (d.comingSoonGp || []).map(reviveGameDates),
      recentGp: (d.recentGp || []).map(reviveGameDates),
      leavingSoonGp: (d.leavingSoonGp || []).map(reviveGameDates),
      storeDeals: (d.storeDeals || d.deals || []).map(reviveGameDates),
      deals: (d.deals || []).map(reviveGameDates),
      fetchedAt: d.fetchedAt,
    };
  } catch {
    return null;
  }
}

function savePortalSnapshot(result) {
  try {
    const compactGame = (g) => ({
      id: g.id,
      title: g.title,
      publisher: g.publisher,
      developer: g.developer || null,
      category: g.category,
      releaseDate: g.releaseDate ? g.releaseDate.toISOString() : null,
      releaseTba: g.releaseTba,
      cover: g.cover,
      coverIsSquare: g.coverIsSquare,
      hero: g.hero,
      cardHero: g.cardHero,
      price: g.price,
      rating: g.rating || null,
      inGamePass: g.inGamePass,
      playAnywhere: Boolean(g.playAnywhere),
      cloudGaming: Boolean(g.cloudGaming),
      platforms: g.platforms,
    });
    const payload = {
      savedAt: Date.now(),
      data: {
        upcoming: (result.upcoming || []).map(compactGame),
        datedUpcoming: (result.datedUpcoming || []).map(compactGame),
        trending: (result.trending || []).map(compactGame),
        comingSoonGp: (result.comingSoonGp || []).map(compactGame),
        recentGp: (result.recentGp || []).map(compactGame),
        leavingSoonGp: (result.leavingSoonGp || []).map(compactGame),
        storeDeals: (result.storeDeals || []).map(compactGame),
        deals: (result.deals || []).map(compactGame),
        fetchedAt: result.fetchedAt,
      },
    };
    localStorage.setItem(PORTAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignora falhas de quota do localStorage
  }
}

function hasActiveStoreDiscount(g) {
  return Boolean(
    g &&
      !isPureUpgrade(g.title) &&
      g.price &&
      typeof g.price.list === 'number' &&
      typeof g.price.msrp === 'number' &&
      g.price.msrp > g.price.list &&
      g.price.list > 0
  );
}

function buildPortalPayload(feed, games) {
  const gpIds = new Set(
    [...(feed.comingSoonGp || []), ...(feed.recentGp || [])].map((id) => id.toUpperCase())
  );
  const cloudGamingIds = new Set(
    (feed.cloudGamingIds || []).map((id) => id.toUpperCase())
  );

  const byId = new Map();
  for (const g of games) {
    if (!g?.id) continue;
    const upperId = g.id.toUpperCase();
    byId.set(upperId, {
      ...g,
      inGamePass: Boolean(g.inGamePass || gpIds.has(upperId)),
      playAnywhere: Boolean(g.playAnywhere || g.features?.includes('Xbox Play Anywhere')),
      cloudGaming: Boolean(
        g.cloudGaming || cloudGamingIds.has(upperId) || g.features?.includes('Jogos na nuvem')
      ),
    });
  }

  const pickList = (ids) =>
    dedupeGames((ids || []).map((id) => byId.get(id.toUpperCase())).filter(Boolean));

  const comingSoonGp = pickList(feed.comingSoonGp);
  const recentGp = pickList(feed.recentGp);
  const leavingSoonGp = pickList(feed.leavingSoonGp);
  const trending = pickList(feed.trending);
  const upcomingStore = pickList(feed.upcomingStore);

  const enriched = dedupeGames([
    ...comingSoonGp,
    ...upcomingStore,
    ...trending,
    ...recentGp,
  ]);

  const currentTs = Date.now();
  const datedUpcoming = enriched
    .filter((g) => !isPureUpgrade(g.title) && g.releaseDate && !g.releaseTba && g.releaseDate.getTime() > currentTs)
    .sort((a, b) => a.releaseDate.getTime() - b.releaseDate.getTime());

  const gpComingKeys = new Set(comingSoonGp.map((g) => baseTitleKey(g.title) || g.id));
  const storeUpcomingKeys = new Set(upcomingStore.map((g) => baseTitleKey(g.title) || g.id));
  const tbaUpcoming = enriched.filter((g) => {
    if (isPureUpgrade(g.title) || (!g.releaseTba && g.releaseDate)) return false;
    const key = baseTitleKey(g.title) || g.id;
    return gpComingKeys.has(key) || (storeUpcomingKeys.has(key) && !g.price);
  });
  const upcoming = dedupeGames([...datedUpcoming, ...tbaUpcoming]);

  const storeDeals = dedupeGames(
    (feed.storeDeals || [])
      .map((id) => byId.get(id.toUpperCase()))
      .filter(hasActiveStoreDiscount)
  );

  const extraDiscounted = [...byId.values()].filter(hasActiveStoreDiscount);
  const deals = dedupeGames([...storeDeals, ...extraDiscounted]);

  return {
    upcoming,
    datedUpcoming,
    trending,
    comingSoonGp,
    recentGp,
    leavingSoonGp,
    storeDeals,
    deals,
    fetchedAt: feed.fetchedAt || new Date().toISOString(),
  };
}

export async function getPortalData(signal, options = {}) {
  const { onPartial } = options;
  const now = Date.now();
  if (cachedPortal && now - cachedAt < PORTAL_CACHE_TTL_MS) {
    return cachedPortal;
  }

  let feed = null;
  try {
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    const feedTimeout = setTimeout(() => controller.abort(), 7500);
    try {
      const res = await fetch('/api/portal-feed', { signal: controller.signal });
      if (res.ok) {
        const json = await res.json();
        if (json?.success && json.data) feed = json.data;
      }
    } finally {
      clearTimeout(feedTimeout);
      signal?.removeEventListener('abort', onAbort);
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }

  if (
    !feed ||
    (!feed.trending?.length &&
      !feed.storeDeals?.length &&
      !feed.comingSoonGp?.length &&
      !feed.recentGp?.length &&
      !feed.upcomingStore?.length)
  ) {
    feed = FALLBACK_FEED;
  }

  // Fase 1 (First Paint Rápido): busca primeiro os IDs prioritários da Home + primeiras ofertas
  const priorityIds = [
    ...(feed.trending || []).slice(0, 14),
    ...(feed.storeDeals || []).slice(0, 14),
    ...(feed.comingSoonGp || []).slice(0, 8),
    ...(feed.upcomingStore || []).slice(0, 12),
    ...(feed.recentGp || []).slice(0, 6),
    ...(feed.leavingSoonGp || []).slice(0, 6),
  ];

  const allIds = [
    ...(feed.storeDeals || []),
    ...(feed.comingSoonGp || []),
    ...(feed.upcomingStore || []),
    ...(feed.trending || []),
    ...(feed.recentGp || []),
    ...(feed.leavingSoonGp || []),
  ];

  if (onPartial) {
    const priorityGames = await getGamesByIds(priorityIds, signal);
    if (priorityGames.length > 0) {
      onPartial(buildPortalPayload(feed, priorityGames));
    }
  }

  // Fase 2: hidrata o restante (os 40 primeiros já vêm do cache em memória do xbox.js) + resolve datas de bundles
  const rawGames = await getGamesByIds(allIds, signal);
  const upcomingCandidateIds = new Set(
    [...(feed.comingSoonGp || []), ...(feed.upcomingStore || [])].map((id) => id.toUpperCase())
  );
  const gamesToResolve = rawGames.filter(
    (g) => upcomingCandidateIds.has(g.id.toUpperCase()) && (g.releaseTba || !g.releaseDate)
  );
  const resolvedSubset = await resolveMissingReleaseDates(gamesToResolve, signal);
  const resolvedById = new Map(resolvedSubset.map((g) => [g.id.toUpperCase(), g]));
  const games = rawGames.map((g) => resolvedById.get(g.id.toUpperCase()) || g);

  const result = buildPortalPayload(feed, games);

  if (games.length > 0) {
    cachedPortal = result;
    cachedAt = Date.now();
    savePortalSnapshot(result);
  }

  return result;
}

export function getRecentGames() {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentGame(game) {
  if (!game?.id || !game?.title) return;
  try {
    const existing = getRecentGames().filter((item) => item.id !== game.id);
    const entry = {
      id: game.id,
      title: game.title,
      publisher: game.publisher || null,
      cardHero: game.cardHero || game.hero || game.cover || null,
      cover: game.cover || null,
      releaseDate: game.releaseDate ? game.releaseDate.toISOString() : null,
      releaseTba: !!game.releaseTba,
      price: game.price || null,
      visitedAt: Date.now(),
    };
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify([entry, ...existing].slice(0, 8)));
  } catch {
    // Ignora caso localStorage esteja indisponível
  }
}

function getZoneOffsetMinutes(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return Math.round((asUtc - date.getTime()) / 60000);
}

const clockFmtCache = new Map();
function formatTimeInZone(date, timeZone) {
  if (!clockFmtCache.has(timeZone)) {
    clockFmtCache.set(
      timeZone,
      new Intl.DateTimeFormat('pt-BR', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
      })
    );
  }
  return clockFmtCache.get(timeZone).format(date);
}

const dayFmtCache = new Map();
function formatWeekdayInZone(date, timeZone) {
  if (!dayFmtCache.has(timeZone)) {
    dayFmtCache.set(
      timeZone,
      new Intl.DateTimeFormat('pt-BR', {
        timeZone,
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
      })
    );
  }
  return dayFmtCache.get(timeZone).format(date);
}

export function getBrasiliaAndNzClocks(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const brTz = 'America/Sao_Paulo';
  const nzTz = 'Pacific/Auckland';

  const brOffset = getZoneOffsetMinutes(d, brTz);
  const nzOffset = getZoneOffsetMinutes(d, nzTz);
  const diffHours = Math.round((nzOffset - brOffset) / 60);

  return {
    brTime: formatTimeInZone(d, brTz),
    brDate: formatWeekdayInZone(d, brTz),
    nzTime: formatTimeInZone(d, nzTz),
    nzDate: formatWeekdayInZone(d, nzTz),
    diffHours,
  };
}
