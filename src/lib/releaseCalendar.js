export const RELEASE_FILTERS = ['all', 'dated', 'tba', 'gamepass'];
export const RELEASE_VIEWS = ['timeline', 'grid'];
export const RELEASE_VIEW_STORAGE_KEY = 'xbox_quando_lanca_releases_view_v1';

const WEEK_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const monthYearFmt = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
});

const monthOnlyFmt = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
});

const shortMonthFmt = new Intl.DateTimeFormat('pt-BR', {
  month: 'short',
});

const shortDayMonthFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
});

function capitalizeFirst(str = '') {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function cleanShortMonth(date) {
  return capitalizeFirst(shortMonthFmt.format(date).replace(/\.$/, ''));
}

function normalizeDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function monthKeyFromDate(date) {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

function isGamePassTitle(game, gamePassIds) {
  if (!game) return false;
  if (game.inGamePass) return true;
  if (gamePassIds && game.id && gamePassIds.has(game.id)) return true;
  return false;
}

function getDiscountPct(game) {
  if (!game?.price || typeof game.price.list !== 'number' || typeof game.price.msrp !== 'number') {
    return 0;
  }
  if (game.price.msrp <= game.price.list || game.price.list <= 0) return 0;
  return Math.round((1 - game.price.list / game.price.msrp) * 100);
}

function sortGroupGames(list, sort, isDated) {
  const copy = [...list];
  if (sort === 'alpha') {
    copy.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'));
    return copy;
  }
  if (sort === 'discount') {
    copy.sort((a, b) => {
      const diff = getDiscountPct(b) - getDiscountPct(a);
      if (diff !== 0) return diff;
      const pa = typeof a.price?.list === 'number' ? a.price.list : Number.MAX_SAFE_INTEGER;
      const pb = typeof b.price?.list === 'number' ? b.price.list : Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
    return copy;
  }
  if (sort === 'priceAsc') {
    copy.sort((a, b) => {
      const pa = typeof a.price?.list === 'number' ? a.price.list : Number.MAX_SAFE_INTEGER;
      const pb = typeof b.price?.list === 'number' ? b.price.list : Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
    return copy;
  }
  if (sort === 'rating') {
    copy.sort((a, b) => {
      const ra = a.rating?.average ?? -1;
      const rb = b.rating?.average ?? -1;
      if (ra !== rb) return rb - ra;
      const ca = a.rating?.count ?? 0;
      const cb = b.rating?.count ?? 0;
      if (ca !== cb) return cb - ca;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
    return copy;
  }
  if (isDated) {
    copy.sort((a, b) => {
      const ta = a.releaseDate ? a.releaseDate.getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.releaseDate ? b.releaseDate.getTime() : Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
  }
  return copy;
}

export function getSavedReleaseView() {
  try {
    const saved = localStorage.getItem(RELEASE_VIEW_STORAGE_KEY);
    if (saved && RELEASE_VIEWS.includes(saved)) return saved;
  } catch {
    // Ignora caso localStorage esteja indisponível
  }
  return 'timeline';
}

export function saveReleaseView(view) {
  if (!RELEASE_VIEWS.includes(view)) return;
  try {
    localStorage.setItem(RELEASE_VIEW_STORAGE_KEY, view);
  } catch {
    // Ignora falhas de persistência
  }
}

/**
 * Segmenta uma lista de jogos futuros em blocos cronológicos para a visão de Linha do Tempo:
 *  - 'this-week': lançamentos com data nos próximos 7 dias (destaque "Lança esta semana")
 *  - 'month-YYYY-MM': lançamentos datados após a janela semanal, agrupados por mês/ano (pt-BR)
 *  - 'tba': títulos sem data definida ("Data a anunciar")
 */
export function groupReleasesByTimeline(games = [], options = {}) {
  const { nowMs = Date.now(), sort = 'soonest', gamePassIds = null } = options;
  const nowDate = new Date(nowMs);
  const currentYear = nowDate.getFullYear();
  const weekEndMs = nowMs + WEEK_WINDOW_MS;
  const weekEndDate = new Date(weekEndMs);

  const weekGames = [];
  const weekMonthKeys = new Set();
  const monthBuckets = new Map();
  const tbaGames = [];

  for (const raw of games) {
    if (!raw?.id) continue;
    const normalizedDate = raw.releaseTba ? null : normalizeDate(raw.releaseDate);
    const inGamePass = isGamePassTitle(raw, gamePassIds);
    const game =
      normalizedDate !== raw.releaseDate || inGamePass !== Boolean(raw.inGamePass)
        ? { ...raw, releaseDate: normalizedDate, inGamePass }
        : raw;

    if (!normalizedDate || game.releaseTba) {
      tbaGames.push(game);
      continue;
    }

    const ts = normalizedDate.getTime();
    const mKey = monthKeyFromDate(normalizedDate);

    if (ts <= weekEndMs) {
      weekGames.push(game);
      weekMonthKeys.add(mKey);
      continue;
    }

    let bucket = monthBuckets.get(mKey);
    if (!bucket) {
      const year = normalizedDate.getFullYear();
      const month = normalizedDate.getMonth();
      const repDate = new Date(year, month, 15, 12, 0, 0);
      bucket = {
        key: mKey,
        year,
        month,
        repDate,
        games: [],
      };
      monthBuckets.set(mKey, bucket);
    }
    bucket.games.push(game);
  }

  let thisWeek = null;
  if (weekGames.length > 0) {
    const sortedWeek = sortGroupGames(weekGames, sort, true);
    const startText = shortDayMonthFmt.format(nowDate).replace(/\.$/, '');
    const endText = shortDayMonthFmt.format(weekEndDate).replace(/\.$/, '');
    thisWeek = {
      id: 'this-week',
      anchorId: 'timeline-esta-semana',
      kind: 'week',
      label: 'Lança esta semana',
      shortLabel: 'Esta semana',
      subtitle: `Próximos 7 dias (${startText} – ${endText})`,
      games: sortedWeek,
      count: sortedWeek.length,
      gamePassCount: sortedWeek.filter((g) => g.inGamePass).length,
    };
  }

  const sortedBuckets = Array.from(monthBuckets.values()).sort((a, b) =>
    a.year !== b.year ? a.year - b.year : a.month - b.month
  );

  const distinctYears = new Set(sortedBuckets.map((b) => b.year));
  const showYearInShortLabel = distinctYears.size > 1 || [...distinctYears].some((y) => y !== currentYear);

  const months = sortedBuckets.map((bucket) => {
    const sortedGames = sortGroupGames(bucket.games, sort, true);
    const fullLabel = capitalizeFirst(monthYearFmt.format(bucket.repDate));
    const monthName = capitalizeFirst(monthOnlyFmt.format(bucket.repDate));
    const shortMon = cleanShortMonth(bucket.repDate);
    const shortLabel =
      showYearInShortLabel && bucket.year !== currentYear
        ? `${shortMon} ${String(bucket.year).slice(-2)}`
        : shortMon;

    return {
      id: `month-${bucket.key}`,
      anchorId: `timeline-${bucket.key}`,
      kind: 'month',
      key: bucket.key,
      year: bucket.year,
      month: bucket.month,
      monthName,
      label: fullLabel,
      shortLabel,
      subtitle: weekMonthKeys.has(bucket.key) ? 'Restante do mês' : null,
      games: sortedGames,
      count: sortedGames.length,
      gamePassCount: sortedGames.filter((g) => g.inGamePass).length,
    };
  });

  let tba = null;
  if (tbaGames.length > 0) {
    const sortedTba = sortGroupGames(tbaGames, sort, false);
    tba = {
      id: 'tba',
      anchorId: 'timeline-tba',
      kind: 'tba',
      label: 'Data a anunciar',
      shortLabel: 'A anunciar',
      subtitle: 'Títulos confirmados na Xbox Store ainda sem dia definido',
      games: sortedTba,
      count: sortedTba.length,
      gamePassCount: sortedTba.filter((g) => g.inGamePass).length,
    };
  }

  const groups = [
    ...(thisWeek ? [thisWeek] : []),
    ...months,
    ...(tba ? [tba] : []),
  ];

  const totalCount = groups.reduce((acc, g) => acc + g.count, 0);
  const totalGamePassCount = groups.reduce((acc, g) => acc + g.gamePassCount, 0);
  const totalDatedCount = (thisWeek?.count || 0) + months.reduce((acc, m) => acc + m.count, 0);

  return {
    groups,
    thisWeek,
    months,
    tba,
    totalCount,
    totalGamePassCount,
    totalDatedCount,
  };
}
