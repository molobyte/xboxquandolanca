import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  Cloud,
  Gamepad2,
  Laptop,
  Monitor,
  Percent,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  Tv,
  X,
} from 'lucide-react';

export const PLATFORM_CHIPS = [
  { id: 'series', label: 'Series X|S', icon: Gamepad2 },
  { id: 'one', label: 'Xbox One', icon: Tv },
  { id: 'pc', label: 'PC', icon: Monitor },
  { id: 'playAnywhere', label: 'Play Anywhere', icon: Laptop },
  { id: 'cloudGaming', label: 'Cloud Gaming', icon: Cloud },
];

export const PRICE_CAP_OPTIONS = [
  { value: '', label: 'Qualquer preço' },
  { value: '0', label: 'Gratuito (R$ 0)' },
  { value: '20', label: 'Até R$ 20' },
  { value: '50', label: 'Até R$ 50' },
  { value: '100', label: 'Até R$ 100' },
  { value: '150', label: 'Até R$ 150' },
  { value: '250', label: 'Até R$ 250' },
];

export const MIN_DISCOUNT_OPTIONS = [
  { value: 0, label: 'Qualquer desconto' },
  { value: 1, label: 'Em oferta (1%+)' },
  { value: 20, label: '20%+ OFF' },
  { value: 50, label: '50%+ OFF' },
  { value: 70, label: '70%+ OFF' },
  { value: 80, label: '80%+ OFF' },
  { value: 90, label: '90%+ OFF' },
];

export const ALL_SORT_OPTIONS = {
  featured: { value: 'featured', label: 'Destaques' },
  discount: { value: 'discount', label: 'Maior desconto' },
  priceAsc: { value: 'priceAsc', label: 'Menor preço' },
  rating: { value: 'rating', label: 'Melhor avaliado' },
  releaseDesc: { value: 'releaseDesc', label: 'Lançamento recente' },
  releaseAsc: { value: 'releaseAsc', label: 'Mais próximos primeiro' },
  alpha: { value: 'alpha', label: 'Ordem alfabética (A-Z)' },
};

export function createCatalogFilterState(defaultSort = 'featured') {
  return {
    query: '',
    platforms: [],
    genre: 'all',
    maxPrice: '',
    minDiscount: 0,
    sort: defaultSort,
  };
}

function normalizeSearchText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getGameDiscountPercent(game) {
  if (!game?.price || typeof game.price.list !== 'number' || typeof game.price.msrp !== 'number') {
    return 0;
  }
  if (game.price.msrp <= game.price.list || game.price.list <= 0) return 0;
  return Math.round((1 - game.price.list / game.price.msrp) * 100);
}

export function matchesPlatformChip(game, chipId) {
  if (!game) return false;
  const platforms = game.platforms || [];
  if (chipId === 'series') return platforms.includes('Xbox Series X|S');
  if (chipId === 'one') return platforms.includes('Xbox One');
  if (chipId === 'pc') return platforms.includes('PC');
  if (chipId === 'playAnywhere') {
    return Boolean(game.playAnywhere || game.features?.includes('Xbox Play Anywhere'));
  }
  if (chipId === 'cloudGaming') {
    return Boolean(game.cloudGaming || game.features?.includes('Jogos na nuvem'));
  }
  return true;
}

export function countActiveCatalogFilters(state, options = {}) {
  if (!state) return 0;
  const { includeQuery = false } = options;
  let count = 0;
  if (includeQuery && state.query?.trim()) count += 1;
  count += (state.platforms || []).length;
  if (state.genre && state.genre !== 'all') count += 1;
  if (state.maxPrice !== '' && state.maxPrice != null) count += 1;
  if (Number(state.minDiscount) > 0) count += 1;
  return count;
}

export function applyCatalogFilters(games = [], state = {}) {
  const {
    query = '',
    platforms = [],
    genre = 'all',
    maxPrice = '',
    minDiscount = 0,
    sort = 'featured',
  } = state;

  const normalizedQuery = normalizeSearchText(query);
  const hasPriceCap = maxPrice !== '' && maxPrice != null && !Number.isNaN(Number(maxPrice));
  const priceCapValue = hasPriceCap ? Number(maxPrice) : null;
  const minDiscountValue = Number(minDiscount) || 0;

  let filtered = games.filter((g) => {
    if (!g) return false;

    if (normalizedQuery) {
      const haystack = normalizeSearchText(
        `${g.title || ''} ${g.publisher || ''} ${g.developer || ''} ${g.category || ''}`
      );
      if (!haystack.includes(normalizedQuery)) return false;
    }

    if (platforms.length > 0) {
      for (const chipId of platforms) {
        if (!matchesPlatformChip(g, chipId)) return false;
      }
    }

    if (genre && genre !== 'all') {
      if (g.category !== genre) return false;
    }

    if (hasPriceCap) {
      if (!g.price || typeof g.price.list !== 'number') return false;
      if (g.price.list > priceCapValue) return false;
    }

    if (minDiscountValue > 0) {
      if (getGameDiscountPercent(g) < minDiscountValue) return false;
    }

    return true;
  });

  if (sort === 'featured') {
    return filtered;
  }

  filtered = [...filtered];

  if (sort === 'discount') {
    filtered.sort((a, b) => {
      const diff = getGameDiscountPercent(b) - getGameDiscountPercent(a);
      if (diff !== 0) return diff;
      const pa = typeof a.price?.list === 'number' ? a.price.list : Number.MAX_SAFE_INTEGER;
      const pb = typeof b.price?.list === 'number' ? b.price.list : Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      return (b.rating?.average ?? -1) - (a.rating?.average ?? -1);
    });
  } else if (sort === 'priceAsc') {
    filtered.sort((a, b) => {
      const pa = typeof a.price?.list === 'number' ? a.price.list : Number.MAX_SAFE_INTEGER;
      const pb = typeof b.price?.list === 'number' ? b.price.list : Number.MAX_SAFE_INTEGER;
      if (pa !== pb) return pa - pb;
      const discDiff = getGameDiscountPercent(b) - getGameDiscountPercent(a);
      if (discDiff !== 0) return discDiff;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
  } else if (sort === 'rating') {
    filtered.sort((a, b) => {
      const ra = a.rating?.average ?? -1;
      const rb = b.rating?.average ?? -1;
      if (ra !== rb) return rb - ra;
      const ca = a.rating?.count ?? 0;
      const cb = b.rating?.count ?? 0;
      if (ca !== cb) return cb - ca;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
  } else if (sort === 'releaseDesc') {
    filtered.sort((a, b) => {
      const ta = a.releaseDate && !a.releaseTba ? a.releaseDate.getTime() : -Infinity;
      const tb = b.releaseDate && !b.releaseTba ? b.releaseDate.getTime() : -Infinity;
      if (ta !== tb) return tb - ta;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
  } else if (sort === 'releaseAsc') {
    filtered.sort((a, b) => {
      const ta = a.releaseDate && !a.releaseTba ? a.releaseDate.getTime() : Number.MAX_SAFE_INTEGER;
      const tb = b.releaseDate && !b.releaseTba ? b.releaseDate.getTime() : Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return (a.title || '').localeCompare(b.title || '', 'pt-BR');
    });
  } else if (sort === 'alpha') {
    filtered.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'));
  }

  return filtered;
}

export default function CatalogFilterBar({
  games = [],
  filteredCount = 0,
  value,
  onChange,
  onReset,
  defaultSort = 'featured',
  sortOptions = ['featured', 'discount', 'priceAsc', 'rating', 'releaseDesc', 'alpha'],
  showPriceFilter = true,
  showDiscountFilter = true,
  searchPlaceholder = 'Buscar nesta lista por jogo, estúdio ou gênero...',
  className = '',
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeFilterCount = useMemo(
    () => countActiveCatalogFilters(value, { includeQuery: false }),
    [value]
  );

  const hasAnyModification = useMemo(
    () =>
      activeFilterCount > 0 ||
      Boolean(value.query?.trim()) ||
      value.sort !== defaultSort,
    [activeFilterCount, value.query, value.sort, defaultSort]
  );

  const genres = useMemo(() => {
    const counts = new Map();
    for (const g of games) {
      if (!g?.category) continue;
      counts.set(g.category, (counts.get(g.category) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'))
      .map(([name, count]) => ({ name, count }));
  }, [games]);

  const platformCounts = useMemo(() => {
    const map = {};
    for (const chip of PLATFORM_CHIPS) {
      let c = 0;
      for (const g of games) {
        if (matchesPlatformChip(g, chip.id)) c += 1;
      }
      map[chip.id] = c;
    }
    return map;
  }, [games]);

  const resolvedSortOptions = useMemo(
    () =>
      sortOptions
        .map((opt) => (typeof opt === 'string' ? ALL_SORT_OPTIONS[opt] : opt))
        .filter(Boolean),
    [sortOptions]
  );

  const updateField = (patch) => {
    onChange({ ...value, ...patch });
  };

  const togglePlatform = (chipId) => {
    const current = value.platforms || [];
    const next = current.includes(chipId)
      ? current.filter((id) => id !== chipId)
      : [...current, chipId];
    updateField({ platforms: next });
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    } else {
      onChange(createCatalogFilterState(defaultSort));
    }
  };

  return (
    <div className={`liquid-glass mt-4 rounded-2xl p-3 sm:p-4 ${className}`}>
      {/* Linha principal: busca instantânea + ordenação + botão mobile de filtros */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex flex-1 items-center">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-white/40"
          />
          <input
            type="search"
            value={value.query}
            onChange={(e) => updateField({ query: e.target.value })}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="liquid-glass-subtle w-full rounded-xl py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-white/40 outline-hidden transition focus:border-xbox-neon/45 focus:bg-white/[0.05] sm:py-2 sm:text-xs"
          />
          {value.query && (
            <button
              type="button"
              onClick={() => updateField({ query: '' })}
              aria-label="Limpar busca"
              className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Toggle mobile para painel de chips e selects */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition md:hidden ${
              mobileOpen || activeFilterCount > 0
                ? 'border-xbox-neon/40 bg-xbox-green/20 text-white'
                : 'border-white/[0.08] bg-white/[0.03] text-white/75 hover:border-white/20 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-xbox-neon" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-xbox-green px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Seletor de ordenação */}
          <div className="relative flex flex-1 items-center sm:flex-initial">
            <ArrowUpDown
              aria-hidden="true"
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-xbox-neon"
            />
            <select
              value={value.sort}
              onChange={(e) => updateField({ sort: e.target.value })}
              aria-label="Ordenar jogos"
              className="liquid-glass-subtle w-full appearance-none rounded-xl py-2 pl-8 pr-8 text-xs font-medium text-white outline-hidden transition hover:border-white/20 focus:border-xbox-neon/45 sm:w-auto"
            >
              {resolvedSortOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0e1210] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-white/45"
            />
          </div>

          {hasAnyModification && (
            <button
              type="button"
              onClick={handleReset}
              title="Limpar todos os filtros"
              className="liquid-glass-subtle hidden items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white md:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5 text-xbox-neon" />
              <span>Limpar</span>
            </button>
          )}
        </div>
      </div>

      {/* Painel secundário: chips de plataforma + gênero + preço + desconto mínimo */}
      <div
        className={`${
          mobileOpen ? 'mt-3 flex' : 'hidden md:mt-3 md:flex'
        } flex-col gap-3 border-t border-white/[0.06] pt-3`}
      >
        {/* Chips de plataforma */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">
            Plataforma:
          </span>
          {PLATFORM_CHIPS.map((chip) => {
            const Icon = chip.icon;
            const active = (value.platforms || []).includes(chip.id);
            const count = platformCounts[chip.id] || 0;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => togglePlatform(chip.id)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                  active
                    ? 'border-xbox-neon/50 bg-xbox-green/25 text-white shadow-[0_0_14px_-4px_rgba(74,222,128,0.45)]'
                    : count === 0
                    ? 'border-white/[0.05] bg-white/[0.02] text-white/35 hover:border-white/15 hover:text-white/60'
                    : 'border-white/[0.08] bg-white/[0.03] text-white/70 hover:border-white/20 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <Icon className={`h-3 w-3 ${active ? 'text-xbox-lime' : 'text-white/45'}`} />
                <span>{chip.label}</span>
                {games.length > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      active ? 'bg-black/35 text-xbox-mint' : 'bg-white/[0.06] text-white/45'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Filtros combinados: gênero, teto de preço e desconto mínimo */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Gênero */}
          <label className="relative flex min-w-[155px] flex-1 items-center sm:flex-initial">
            <span className="sr-only">Gênero</span>
            <Tag
              aria-hidden="true"
              className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/40"
            />
            <select
              value={value.genre}
              onChange={(e) => updateField({ genre: e.target.value })}
              className={`liquid-glass-subtle w-full appearance-none rounded-xl py-2 pl-8 pr-8 text-xs font-medium outline-hidden transition hover:border-white/20 focus:border-xbox-neon/45 sm:w-auto ${
                value.genre !== 'all' ? 'border-xbox-neon/40 text-xbox-mint' : 'text-white/80'
              }`}
            >
              <option value="all" className="bg-[#0e1210] text-white">
                Todos os gêneros
              </option>
              {genres.map((g) => (
                <option key={g.name} value={g.name} className="bg-[#0e1210] text-white">
                  {g.name} ({g.count})
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-white/45"
            />
          </label>

          {/* Teto de preço em R$ */}
          {showPriceFilter && (
            <label className="relative flex min-w-[140px] flex-1 items-center sm:flex-initial">
              <span className="sr-only">Preço máximo em reais</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 font-mono text-[11px] font-semibold text-white/45"
              >
                R$
              </span>
              <select
                value={value.maxPrice}
                onChange={(e) => updateField({ maxPrice: e.target.value })}
                className={`liquid-glass-subtle w-full appearance-none rounded-xl py-2 pl-9 pr-8 text-xs font-medium outline-hidden transition hover:border-white/20 focus:border-xbox-neon/45 sm:w-auto ${
                  value.maxPrice !== '' ? 'border-xbox-neon/40 text-xbox-mint' : 'text-white/80'
                }`}
              >
                {PRICE_CAP_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0e1210] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-white/45"
              />
            </label>
          )}

          {/* Desconto mínimo (%) */}
          {showDiscountFilter && (
            <label className="relative flex min-w-[155px] flex-1 items-center sm:flex-initial">
              <span className="sr-only">Desconto mínimo</span>
              <Percent
                aria-hidden="true"
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/40"
              />
              <select
                value={String(value.minDiscount)}
                onChange={(e) => updateField({ minDiscount: Number(e.target.value) })}
                className={`liquid-glass-subtle w-full appearance-none rounded-xl py-2 pl-8 pr-8 text-xs font-medium outline-hidden transition hover:border-white/20 focus:border-xbox-neon/45 sm:w-auto ${
                  Number(value.minDiscount) > 0 ? 'border-xbox-neon/40 text-xbox-mint' : 'text-white/80'
                }`}
              >
                {MIN_DISCOUNT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[#0e1210] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-white/45"
              />
            </label>
          )}

          {/* Status & botão limpar no mobile */}
          <div className="ml-auto flex items-center gap-2 pt-0.5 sm:pt-0">
            {games.length > 0 && (
              <span className="font-mono text-[11px] text-white/50">
                {filteredCount === games.length
                  ? `${games.length} ${games.length === 1 ? 'título' : 'títulos'}`
                  : `${filteredCount} de ${games.length} títulos`}
              </span>
            )}
            {hasAnyModification && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white md:hidden"
              >
                <RotateCcw className="h-3 w-3 text-xbox-neon" />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
