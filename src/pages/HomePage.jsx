import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Gamepad2,
  History,
  Info,
  LayoutGrid,
  Sparkles,
  Tag,
} from 'lucide-react';
import XboxLogo from '../components/XboxLogo.jsx';
import SmartSearch from '../components/SmartSearch.jsx';
import PortalHeader from '../components/PortalHeader.jsx';
import PortalFooter from '../components/PortalFooter.jsx';
import GamePortalCard from '../components/GamePortalCard.jsx';
import ReleasesTimeline from '../components/ReleasesTimeline.jsx';
import CatalogFilterBar, {
  applyCatalogFilters,
  createCatalogFilterState,
} from '../components/CatalogFilterBar.jsx';
import {
  NzTimezoneWidget,
  PortalPostsWidget,
  RewardsCalculatorWidget,
  StoreLookupGuideWidget,
} from '../components/PortalSidebarTools.jsx';
import {
  getCachedPortalSnapshot,
  getPortalData,
  getRecentGames,
} from '../lib/portal.js';
import {
  getSavedReleaseView,
  groupReleasesByTimeline,
  saveReleaseView,
} from '../lib/releaseCalendar.js';
import { gamePath, navigate, sectionPath } from '../lib/router.js';

const QUICK_PICKS = [
  { id: '9P3H4968GRSM', label: 'Grand Theft Auto VI' },
  { id: '9PMN4DGRT1LN', label: 'Fable' },
  { id: '9NW6JK0ZC9J6', label: 'Tropico 7' },
  { id: '9N431PX143P8', label: 'Forza Horizon 6' },
  { id: '9N4PT8HGCDHQ', label: 'Gears of War: E-Day' },
];

export default function HomePage({ section = 'geral', releaseFilter = 'all' }) {
  const [portal, setPortal] = useState(() => getCachedPortalSnapshot());
  const [loading, setLoading] = useState(() => !getCachedPortalSnapshot());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [bgIndex, setBgIndex] = useState(0);
  const [recentGames, setRecentGames] = useState(() => getRecentGames());

  // Sub-filtros das seções
  const [popularTab, setPopularTab] = useState('trending');
  const [gpOverviewTab, setGpOverviewTab] = useState('comingSoonGp');
  const [offersFilter, setOffersFilter] = useState('deals');
  const [gpFilter, setGpFilter] = useState('comingSoon');

  const handleReleaseFilterChange = (nextFilter) => {
    navigate(sectionPath('lancamentos', { filter: nextFilter }), { replace: true });
  };

  useEffect(() => {
    document.title = 'Quando Lança?';
  }, []);

  useEffect(() => {
    setRecentGames(getRecentGames());
  }, [section]);

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const hasInitialSnapshot = Boolean(getCachedPortalSnapshot());
    if (!hasInitialSnapshot) setLoading(true);

    getPortalData(controller.signal, {
      onPartial: (partialData) => {
        if (controller.signal.aborted) return;
        setPortal((prev) => prev || partialData);
        setLoading(false);
      },
    })
      .then((data) => {
        if (controller.signal.aborted) return;
        setPortal(data);
        setLoading(false);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError' && !hasInitialSnapshot) {
          setPortal((prev) =>
            prev || {
              upcoming: [],
              datedUpcoming: [],
              trending: [],
              comingSoonGp: [],
              recentGp: [],
              leavingSoonGp: [],
              storeDeals: [],
              deals: [],
            }
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const heroBgPool = useMemo(() => {
    if (!portal) return [];
    const combined = [
      ...(portal.datedUpcoming || []),
      ...(portal.trending || []),
      ...(portal.comingSoonGp || []),
      ...(portal.upcoming || []),
    ];
    const seen = new Set();
    const out = [];
    for (const g of combined) {
      if (!g?.id || seen.has(g.id) || !g.hero) continue;
      seen.add(g.id);
      out.push(g);
      if (out.length >= 8) break;
    }
    return out;
  }, [portal]);

  const isOverview = section === 'geral';

  useEffect(() => {
    if (!isOverview || heroBgPool.length <= 1) return;
    const t = setInterval(() => {
      setBgIndex((i) => (i + 1) % heroBgPool.length);
    }, 7000);
    return () => clearInterval(t);
  }, [isOverview, heroBgPool.length]);

  const activeBgIndex = heroBgPool.length ? bgIndex % heroBgPool.length : 0;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-xbox-bg text-neutral-100">
      {/* Atmosfera de fundo sutil (radial-gradient sem filtro blur pesado para evitar estouro de VRAM no iOS Safari) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -left-32 top-0 h-[38rem] w-[38rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(16, 124, 16, 0.14) 0%, rgba(16, 124, 16, 0) 70%)',
          }}
        />
        <div
          className="absolute -right-24 top-1/4 h-[34rem] w-[34rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 70%)',
          }}
        />
        <div className="absolute inset-0 bg-grid opacity-[0.03]" />
      </div>

      <PortalHeader activeSection={section} overlayHero={isOverview} />

      {isOverview ? (
        <>
          {/* HERO CENTRAL DE BUSCA COM BACKGROUNDS EM MOVIMENTO E CROSSFADE */}
          <HeroSearchSection
            bgSlides={heroBgPool}
            activeBgIndex={activeBgIndex}
            recentGames={recentGames}
          />

          <main className="relative z-20 mx-auto w-full min-w-0 max-w-[1480px] flex-1 px-4 pt-4 sm:px-6 lg:px-10">
            <OverviewSection
              portal={portal}
              loading={loading}
              nowMs={nowMs}
              popularTab={popularTab}
              setPopularTab={setPopularTab}
              gpOverviewTab={gpOverviewTab}
              setGpOverviewTab={setGpOverviewTab}
              onSeeAllOffers={(tab) => {
                setOffersFilter(tab === 'deals' ? 'deals' : tab === 'free' ? 'free' : 'trending');
                navigate(sectionPath('ofertas'));
              }}
            />
          </main>
        </>
      ) : (
        <main className="relative z-10 mx-auto w-full min-w-0 max-w-[1480px] flex-1 px-4 pt-6 sm:px-6 sm:pt-8 lg:px-10">
          <h1 className="text-left font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
            {section === 'lancamentos' && 'Radar de Próximos Lançamentos'}
            {section === 'ofertas' && 'Em Alta & Ofertas na Microsoft Store'}
            {section === 'gamepass' && 'Catálogo Xbox Game Pass'}
            {section === 'ferramentas' && 'Ferramentas, Truque da Nova Zelândia & Rewards'}
          </h1>

          {section === 'lancamentos' && (
            <ReleasesSection
              portal={portal}
              loading={loading}
              nowMs={nowMs}
              filter={releaseFilter}
              setFilter={handleReleaseFilterChange}
            />
          )}

          {section === 'ofertas' && (
            <OffersSection
              portal={portal}
              loading={loading}
              nowMs={nowMs}
              filter={offersFilter}
              setFilter={setOffersFilter}
            />
          )}

          {section === 'gamepass' && (
            <GamePassSection
              portal={portal}
              loading={loading}
              nowMs={nowMs}
              filter={gpFilter}
              setFilter={setGpFilter}
            />
          )}

          {section === 'ferramentas' && <ToolsSection />}
        </main>
      )}

      <PortalFooter />
    </div>
  );
}

function HeroSearchSection({ bgSlides, activeBgIndex, recentGames }) {
  const isCompactScreen = typeof window !== 'undefined' && window.innerWidth < 640;

  return (
    <section className="relative flex min-h-[58vh] flex-col items-center justify-center px-3.5 pb-10 pt-24 sm:min-h-[76vh] sm:px-6 sm:pb-16 sm:pt-36 lg:min-h-[78vh] lg:px-10 lg:pt-28">
      {/* Camada de backgrounds em movimento lento e crossfade suave */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0a0d0b]">
        <div
          className="absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(16, 124, 16, 0.24) 0%, rgba(16, 124, 16, 0) 70%)',
          }}
        />

        {bgSlides.map((slide, idx) => {
          const isActive = idx === activeBgIndex;
          const isNext = !isCompactScreen && bgSlides.length > 1 && idx === (activeBgIndex + 1) % bgSlides.length;
          if (!isActive && !isNext) return null;

          const bgSrc = isCompactScreen ? slide.cardHero || slide.hero : slide.hero;

          return (
            <div
              key={slide.id}
              aria-hidden="true"
              className={`animate-fade-in absolute inset-0 transition-opacity duration-[1800ms] ease-in-out ${
                isActive ? 'opacity-65' : 'opacity-0'
              }`}
            >
              <img
                src={bgSrc}
                alt=""
                loading={isActive ? 'eager' : 'lazy'}
                decoding="async"
                className="hero-bg-drift h-full w-full object-cover object-center"
                style={{ animationDirection: idx % 2 === 0 ? 'normal' : 'reverse' }}
              />
            </div>
          );
        })}

        {/* Scrim radial e vertical em tons Xbox para leitura nítida da busca */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,11,9,0.5)_0%,rgba(8,11,9,0.82)_72%,rgba(10,13,11,0.96)_100%)]" />
        <div className="absolute inset-0 bg-linear-to-b from-[#070908]/80 via-[#080b09]/30 to-[#0a0d0b]" />
      </div>

      {/* Conteúdo central focado na busca */}
      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <span
          className="liquid-glass-subtle inline-flex h-9 w-9 items-center justify-center rounded-full sm:h-11 sm:w-11"
          aria-label="Xbox"
        >
          <XboxLogo className="h-4 w-4 text-xbox-neon sm:h-5 sm:w-5" />
        </span>

        <h1 className="mt-3.5 font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)] sm:mt-5 sm:text-5xl lg:text-6xl">
          Quando lança<span className="text-xbox-neon">?</span>
        </h1>

        <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-white/65 sm:mt-3 sm:text-base">
          Consulte datas de lançamento, horários oficiais, contagem regressiva e histórico de preços de qualquer jogo na Xbox Store Brasil.
        </p>

        <div className="mt-5 w-full sm:mt-7">
          <SmartSearch
            size="hero"
            slashShortcut
            placeholder="Digite o nome do jogo ou cole o link da Microsoft Store..."
          />
        </div>

        <div className="mt-4 flex w-full flex-col items-center gap-2 sm:mt-5 sm:gap-2.5">
          <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 text-xs">
            <span className="mr-0.5 text-[10px] font-medium text-white/45 sm:mr-1 sm:text-[11px]">
              Populares:
            </span>
            {QUICK_PICKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(gamePath(item.id))}
                className="liquid-glass-subtle rounded-full px-2.5 py-1 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:px-3 sm:py-1.5 sm:text-xs"
              >
                {item.label}
              </button>
            ))}
          </div>

          {recentGames.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 text-xs">
              <span className="mr-0.5 inline-flex items-center gap-1 text-[10px] font-medium text-white/45 sm:mr-1 sm:text-[11px]">
                <History className="h-3 w-3 text-white/50" />
                Recentes:
              </span>
              {recentGames.slice(0, 5).map((rg) => (
                <button
                  key={rg.id}
                  type="button"
                  onClick={() => navigate(gamePath(rg.id))}
                  className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] text-white/70 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:px-3 sm:py-1.5 sm:text-xs"
                >
                  <span className="max-w-[140px] truncate sm:max-w-[160px]">{rg.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function OverviewSection({
  portal,
  loading,
  nowMs,
  popularTab,
  setPopularTab,
  gpOverviewTab,
  setGpOverviewTab,
  onSeeAllOffers,
}) {
  const popularRailRef = useRef(null);

  const popularItems = useMemo(() => {
    if (!portal) return [];
    if (popularTab === 'deals') return (portal.deals || []).slice(0, 12);
    if (popularTab === 'free') {
      return (portal.trending || []).filter((g) => g.price && g.price.list === 0).slice(0, 12);
    }
    return (portal.trending || []).slice(0, 12);
  }, [portal, popularTab]);

  const upcomingCards = useMemo(() => (portal?.upcoming || []).slice(0, 8), [portal]);

  const gpItems = useMemo(() => {
    if (!portal) return [];
    if (gpOverviewTab === 'recentGp') return (portal.recentGp || []).slice(0, 6);
    if (gpOverviewTab === 'leavingSoonGp') return (portal.leavingSoonGp || []).slice(0, 6);
    return (portal.comingSoonGp || []).slice(0, 6);
  }, [portal, gpOverviewTab]);

  const scrollPopular = (dir) => {
    if (!popularRailRef.current) return;
    popularRailRef.current.scrollBy({ left: dir * 660, behavior: 'smooth' });
  };

  return (
    <div className="mt-2 space-y-10 sm:mt-4 sm:space-y-14">
      {/* BLOCO 1: POPULARES & OFERTAS (Cards Poster estilo "Popular Games") */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
          <div>
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45 sm:text-[11px] sm:tracking-[0.16em]">
              <Flame className="h-3 w-3 text-xbox-neon sm:h-3.5 sm:w-3.5" />
              Microsoft Store Brasil
            </span>
            <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:mt-1 sm:text-3xl">
              Populares na Loja
            </h2>
          </div>

          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-wrap">
            <div className="liquid-pill-bar flex items-center gap-0.5 rounded-full p-1">
              {[
                { id: 'trending', label: 'Em Alta' },
                { id: 'deals', label: 'Ofertas' },
                { id: 'free', label: 'Gratuitos' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPopularTab(tab.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${
                    popularTab === tab.id
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => scrollPopular(-1)}
                aria-label="Rolar populares para a esquerda"
                className="liquid-glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition hover:border-white/20 hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollPopular(1)}
                aria-label="Rolar populares para a direita"
                className="liquid-glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition hover:border-white/20 hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onSeeAllOffers(popularTab)}
              className="liquid-glass-subtle inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <span>Ver todos</span>
              <ArrowRight className="h-3 w-3 text-white/50 sm:h-3.5 sm:w-3.5" />
            </button>
          </div>
        </div>

        {loading ? (
          <PosterRailSkeleton count={6} />
        ) : popularItems.length > 0 ? (
          <div
            ref={popularRailRef}
            className="no-scrollbar mt-4 flex snap-x gap-3 overflow-x-auto pb-2 scroll-smooth sm:mt-5 sm:gap-4"
          >
            {popularItems.map((g, idx) => (
              <div
                key={g.id}
                className="w-[152px] shrink-0 snap-start sm:w-[205px] lg:w-[225px]"
              >
                <GamePortalCard game={g} nowMs={nowMs} variant="poster" priority={idx < 4} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyStrip text="Nenhum título encontrado nesta aba no momento." />
        )}
      </section>

      {/* BLOCO 2: PRÓXIMOS LANÇAMENTOS (Cards Largos estilo "Latest Releases") */}
      <section>
        <SectionHeader
          icon={CalendarClock}
          eyebrow="Calendário Oficial"
          title="Próximos Lançamentos"
          actionLabel="Ver calendário completo"
          onAction={() => navigate(sectionPath('lancamentos'))}
        />

        {loading ? (
          <CardsSkeleton count={8} />
        ) : upcomingCards.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {upcomingCards.map((g, idx) => (
              <GamePortalCard key={g.id} game={g} nowMs={nowMs} variant="wide" priority={idx < 4} />
            ))}
          </div>
        ) : (
          <EmptyStrip text="Nenhum lançamento futuro encontrado no momento. Use a busca acima para consultar qualquer título." />
        )}
      </section>

      {/* BLOCO 3: RADAR GAME PASS ("Hot News!" cards horizontais) + FERRAMENTAS ("Detail orders") */}
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
        <section className="min-w-0 xl:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-2.5 sm:gap-3">
            <div>
              <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45 sm:text-[11px] sm:tracking-[0.16em]">
                <Gamepad2 className="h-3 w-3 text-xbox-neon sm:h-3.5 sm:w-3.5" />
                Catálogo por Assinatura
              </span>
              <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:mt-1 sm:text-3xl">
                Radar Game Pass
              </h2>
            </div>

            <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-wrap">
              <div className="liquid-pill-bar flex items-center gap-0.5 rounded-full p-1">
                {[
                  { id: 'comingSoonGp', label: 'Chegando' },
                  { id: 'recentGp', label: 'Novos' },
                  { id: 'leavingSoonGp', label: 'Saindo' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setGpOverviewTab(tab.id)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${
                      gpOverviewTab === tab.id
                        ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigate(sectionPath('gamepass'))}
                className="liquid-glass-subtle inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white sm:px-3.5 sm:py-2 sm:text-xs"
              >
                <span>Ver catálogo</span>
                <ArrowRight className="h-3 w-3 text-white/50 sm:h-3.5 sm:w-3.5" />
              </button>
            </div>
          </div>

          {loading ? (
            <EditorialSkeleton count={6} />
          ) : gpItems.length > 0 ? (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:mt-5 sm:gap-4 md:grid-cols-2">
              {gpItems.map((g) => (
                <GamePortalCard
                  key={g.id}
                  game={{ ...g, inGamePass: true }}
                  nowMs={nowMs}
                  variant="editorial"
                  badgeOverride={
                    gpOverviewTab === 'leavingSoonGp'
                      ? { label: 'Saindo em breve', tone: 'imminent' }
                      : null
                  }
                />
              ))}
            </div>
          ) : (
            <EmptyStrip text="Nenhum título disponível nesta categoria do Game Pass no momento." />
          )}
        </section>

        {/* Barra Lateral de Ferramentas e Postagens */}
        <aside className="min-w-0 space-y-5 xl:col-span-4">
          <RewardsCalculatorWidget />
          <PortalPostsWidget />
        </aside>
      </div>
    </div>
  );
}

function getReleasesPageSize() {
  if (typeof window !== 'undefined' && window.innerWidth < 640) {
    return 15;
  }
  return 16;
}

function ReleasesSection({ portal, loading, nowMs, filter, setFilter }) {
  const [viewMode, setViewMode] = useState(() => getSavedReleaseView());
  const [pageSize, setPageSize] = useState(() => getReleasesPageSize());
  const [visibleCount, setVisibleCount] = useState(() => getReleasesPageSize());
  const [catalogFilters, setCatalogFilters] = useState(() =>
    createCatalogFilterState('releaseAsc')
  );

  const handleViewChange = (nextView) => {
    setViewMode(nextView);
    saveReleaseView(nextView);
  };

  useEffect(() => {
    const onResize = () => {
      const nextSize = getReleasesPageSize();
      setPageSize(nextSize);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setVisibleCount(getReleasesPageSize());
  }, [filter, viewMode, catalogFilters]);

  const gamePassIds = useMemo(
    () => new Set((portal?.comingSoonGp || []).map((g) => g.id)),
    [portal]
  );

  const baseItems = useMemo(() => {
    if (!portal) return [];
    let list = (portal.upcoming || []).map((g) =>
      gamePassIds.has(g.id) && !g.inGamePass ? { ...g, inGamePass: true } : g
    );
    if (filter === 'dated') list = list.filter((g) => g.releaseDate && !g.releaseTba);
    if (filter === 'tba') list = list.filter((g) => g.releaseTba || !g.releaseDate);
    if (filter === 'gamepass') {
      list = list.filter((g) => gamePassIds.has(g.id) || g.inGamePass);
    }
    return list;
  }, [portal, filter, gamePassIds]);

  const items = useMemo(
    () => applyCatalogFilters(baseItems, catalogFilters),
    [baseItems, catalogFilters]
  );

  const timelineSort = catalogFilters.sort === 'releaseAsc' ? 'soonest' : catalogFilters.sort;

  const timeline = useMemo(
    () => groupReleasesByTimeline(items, { nowMs, sort: timelineSort, gamePassIds }),
    [items, nowMs, timelineSort, gamePassIds]
  );

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMore = visibleCount < items.length;
  const remainingCount = Math.max(0, items.length - visibleCount);
  const nextBatchCount = Math.min(pageSize, remainingCount);
  const resetFilters = () => setCatalogFilters(createCatalogFilterState('releaseAsc'));

  return (
    <section id="releases-toolbar" className="mt-6 scroll-mt-32 lg:scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-pill-bar no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-full p-1 sm:w-auto sm:flex-wrap">
          {[
            { id: 'all', label: 'Todos próximos' },
            { id: 'dated', label: 'Com data marcada' },
            { id: 'tba', label: 'A anunciar' },
            { id: 'gamepass', label: 'Chegando ao Game Pass' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              aria-pressed={filter === btn.id}
              className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${
                filter === btn.id
                  ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Alternador Linha do Tempo vs. Grade */}
          <div
            role="group"
            aria-label="Modo de visualização dos lançamentos"
            className="liquid-pill-bar inline-flex items-center gap-0.5 rounded-full p-1"
          >
            {[
              { id: 'timeline', label: 'Linha do Tempo', icon: CalendarRange },
              { id: 'grid', label: 'Grade', icon: LayoutGrid },
            ].map((mode) => {
              const Icon = mode.icon;
              const active = viewMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleViewChange(mode.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:py-1 sm:text-xs ${
                    active
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? 'text-xbox-neon' : 'text-white/45'}`} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {!loading && (
            <span className="liquid-glass-subtle rounded-full px-3 py-1.5 font-mono text-xs text-white/60">
              {viewMode === 'timeline'
                ? `${items.length} ${items.length === 1 ? 'título' : 'títulos'}`
                : `${visibleItems.length} de ${items.length} títulos`}
            </span>
          )}
        </div>
      </div>

      <CatalogFilterBar
        games={baseItems}
        filteredCount={items.length}
        value={catalogFilters}
        onChange={setCatalogFilters}
        onReset={resetFilters}
        defaultSort="releaseAsc"
        sortOptions={['releaseAsc', 'alpha', 'priceAsc', 'discount', 'rating']}
        searchPlaceholder="Buscar próximos lançamentos por jogo, estúdio ou gênero..."
      />

      {loading ? (
        viewMode === 'timeline' ? (
          <TimelineSkeleton />
        ) : (
          <CardsSkeleton count={8} />
        )
      ) : items.length > 0 ? (
        viewMode === 'timeline' ? (
          <ReleasesTimeline
            timeline={timeline}
            nowMs={nowMs}
            topAnchorId="releases-toolbar"
          />
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleItems.map((g, idx) => (
                <GamePortalCard
                  key={g.id}
                  game={g}
                  nowMs={nowMs}
                  variant="wide"
                  priority={idx < 4}
                  dayOneGamePass={g.inGamePass}
                />
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + pageSize)}
                  className="liquid-glass group inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-xs font-semibold text-white transition hover:border-xbox-neon/45 hover:bg-xbox-green/20 sm:text-sm"
                >
                  <span>Carregar mais (+{nextBatchCount})</span>
                  <ChevronDown className="h-4 w-4 text-xbox-neon transition-transform group-hover:translate-y-0.5" />
                </button>
                <span className="font-mono text-[11px] text-white/45">
                  Exibindo {visibleItems.length} de {items.length} lançamentos
                </span>
              </div>
            )}
          </>
        )
      ) : (
        <EmptyStrip
          text={
            baseItems.length > 0
              ? 'Nenhum lançamento encontrado para essa combinação de filtros.'
              : 'Nenhum jogo encontrado para este filtro.'
          }
          actionLabel={baseItems.length > 0 ? 'Limpar filtros' : null}
          onAction={baseItems.length > 0 ? resetFilters : null}
        />
      )}
    </section>
  );
}

const OFFERS_PAGE_SIZE = 25;

function OffersSection({ portal, loading, nowMs, filter, setFilter }) {
  const [catalogFilters, setCatalogFilters] = useState(() =>
    createCatalogFilterState('featured')
  );
  const [visibleCount, setVisibleCount] = useState(OFFERS_PAGE_SIZE);

  useEffect(() => {
    setVisibleCount(OFFERS_PAGE_SIZE);
  }, [filter, catalogFilters]);

  useEffect(() => {
    if (filter === 'free') {
      setCatalogFilters((prev) =>
        prev.maxPrice !== '' || prev.minDiscount > 0 || prev.sort === 'discount' || prev.sort === 'priceAsc'
          ? {
              ...prev,
              maxPrice: '',
              minDiscount: 0,
              sort:
                prev.sort === 'discount' || prev.sort === 'priceAsc' ? 'featured' : prev.sort,
            }
          : prev
      );
    }
  }, [filter]);

  const tabCounts = useMemo(
    () => ({
      deals: (portal?.deals || []).length,
      trending: (portal?.trending || []).length,
      free: (portal?.trending || []).filter((g) => g.price && g.price.list === 0).length,
    }),
    [portal]
  );

  const baseItems = useMemo(() => {
    if (!portal) return [];
    if (filter === 'deals') return portal.deals || [];
    if (filter === 'free') {
      return (portal.trending || []).filter((g) => g.price && g.price.list === 0);
    }
    return portal.trending || [];
  }, [portal, filter]);

  const items = useMemo(
    () => applyCatalogFilters(baseItems, catalogFilters),
    [baseItems, catalogFilters]
  );

  const visibleItems = useMemo(() => items.slice(0, visibleCount), [items, visibleCount]);
  const hasMore = visibleCount < items.length;
  const nextBatchCount = Math.min(OFFERS_PAGE_SIZE, Math.max(0, items.length - visibleCount));
  const resetFilters = () => setCatalogFilters(createCatalogFilterState('featured'));

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-pill-bar no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-full p-1 sm:w-auto sm:flex-wrap">
          {[
            { id: 'deals', label: 'Ofertas na Loja BR', icon: Tag, count: tabCounts.deals },
            { id: 'trending', label: 'Em Alta na Loja BR', icon: Flame, count: tabCounts.trending },
            { id: 'free', label: 'Gratuitos para Jogar', icon: Sparkles, count: tabCounts.free },
          ].map((btn) => {
            const Icon = btn.icon;
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${
                  active
                    ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-xbox-neon' : 'text-white/40'}`} />
                <span>{btn.label}</span>
                {!loading && btn.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      active ? 'bg-black/35 text-xbox-mint' : 'bg-white/[0.06] text-white/45'
                    }`}
                  >
                    {btn.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {!loading && (
          <span className="liquid-glass-subtle rounded-full px-3 py-1 font-mono text-xs text-white/60">
            {items.length} {items.length === 1 ? 'título' : 'títulos'}
          </span>
        )}
      </div>

      <CatalogFilterBar
        games={baseItems}
        filteredCount={items.length}
        value={catalogFilters}
        onChange={setCatalogFilters}
        onReset={resetFilters}
        defaultSort="featured"
        sortOptions={
          filter === 'free'
            ? ['featured', 'rating', 'releaseDesc', 'alpha']
            : ['featured', 'discount', 'priceAsc', 'rating', 'releaseDesc', 'alpha']
        }
        showPriceFilter={filter !== 'free'}
        showDiscountFilter={filter !== 'free'}
        searchPlaceholder={
          filter === 'deals'
            ? 'Buscar ofertas da Xbox Store BR por jogo, estúdio ou gênero...'
            : 'Buscar nesta lista por jogo, estúdio ou gênero...'
        }
      />

      {loading ? (
        <PosterGridSkeleton count={10} />
      ) : items.length > 0 ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleItems.map((g, idx) => (
              <GamePortalCard
                key={g.id}
                game={g}
                nowMs={nowMs}
                variant="poster"
                priority={idx < 5}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-8 flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + OFFERS_PAGE_SIZE)}
                className="liquid-glass group inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-xs font-semibold text-white transition hover:border-xbox-neon/45 hover:bg-xbox-green/20 sm:text-sm"
              >
                <span>Carregar mais (+{nextBatchCount})</span>
                <ChevronDown className="h-4 w-4 text-xbox-neon transition-transform group-hover:translate-y-0.5" />
              </button>
              <span className="font-mono text-[11px] text-white/45">
                Exibindo {visibleItems.length} de {items.length} títulos
              </span>
            </div>
          )}
        </>
      ) : (
        <EmptyStrip
          text={
            baseItems.length > 0
              ? 'Nenhum título encontrado para essa combinação de filtros.'
              : 'Nenhuma oferta ativa encontrada nesta listagem no momento.'
          }
          actionLabel={baseItems.length > 0 ? 'Limpar filtros' : null}
          onAction={baseItems.length > 0 ? resetFilters : null}
        />
      )}
    </section>
  );
}

function GamePassSection({ portal, loading, nowMs, filter, setFilter }) {
  const [catalogFilters, setCatalogFilters] = useState(() =>
    createCatalogFilterState('featured')
  );

  const baseItems = useMemo(() => {
    if (!portal) return [];
    if (filter === 'recent') return portal.recentGp || [];
    if (filter === 'leavingSoon') return portal.leavingSoonGp || [];
    return portal.comingSoonGp || [];
  }, [portal, filter]);

  const items = useMemo(
    () => applyCatalogFilters(baseItems, catalogFilters),
    [baseItems, catalogFilters]
  );

  const resetFilters = () => setCatalogFilters(createCatalogFilterState('featured'));

  return (
    <section className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-pill-bar no-scrollbar flex w-full items-center gap-1 overflow-x-auto rounded-full p-1 sm:w-auto sm:flex-wrap">
          {[
            { id: 'comingSoon', label: 'Chegando ao Game Pass' },
            { id: 'recent', label: 'Adicionados recentemente' },
            { id: 'leavingSoon', label: 'Saindo em breve' },
          ].map((btn) => {
            const active = filter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                aria-pressed={active}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium transition sm:px-3.5 sm:py-1.5 sm:text-xs ${
                  active
                    ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                <Gamepad2 className={`h-3.5 w-3.5 ${active ? 'text-xbox-neon' : 'text-white/40'}`} />
                {btn.label}
              </button>
            );
          })}
        </div>
        {!loading && (
          <span className="liquid-glass-subtle rounded-full px-3 py-1 font-mono text-xs text-white/60">
            {items.length} {items.length === 1 ? 'título' : 'títulos'}
          </span>
        )}
      </div>

      <CatalogFilterBar
        games={baseItems}
        filteredCount={items.length}
        value={catalogFilters}
        onChange={setCatalogFilters}
        onReset={resetFilters}
        defaultSort="featured"
        sortOptions={['featured', 'releaseDesc', 'rating', 'priceAsc', 'discount', 'alpha']}
        searchPlaceholder="Buscar no Game Pass por jogo, estúdio ou gênero..."
      />

      {loading ? (
        <EditorialSkeleton count={6} columns={3} />
      ) : items.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((g) => (
            <GamePortalCard
              key={g.id}
              game={{ ...g, inGamePass: true }}
              nowMs={nowMs}
              variant="editorial"
              badgeOverride={
                filter === 'leavingSoon'
                  ? { label: 'Saindo em breve', tone: 'imminent' }
                  : null
              }
            />
          ))}
        </div>
      ) : (
        <EmptyStrip
          text={
            baseItems.length > 0
              ? 'Nenhum título do Game Pass encontrado para essa combinação de filtros.'
              : 'Catálogo Game Pass indisponível no momento.'
          }
          actionLabel={baseItems.length > 0 ? 'Limpar filtros' : null}
          onAction={baseItems.length > 0 ? resetFilters : null}
        />
      )}
    </section>
  );
}

function ToolsSection() {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <NzTimezoneWidget expanded />
        <RewardsCalculatorWidget expanded />
        <div className="space-y-6">
          <StoreLookupGuideWidget />
          <div className="liquid-glass rounded-2xl p-5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/60">
              <Info className="h-3.5 w-3.5 text-xbox-neon" />
              Tipos de Lançamento no Xbox
            </div>
            <div className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-white/60">
              <div className="liquid-glass-subtle rounded-xl p-3">
                <strong className="block font-semibold text-white">
                  1. Lançamento Local (Meia-noite regional)
                </strong>
                Cada país libera às 00:00 do seu próprio fuso horário. É quando o Truque da Nova Zelândia funciona melhor, antecipando o jogo em até 15h–16h no Brasil.
              </div>
              <div className="liquid-glass-subtle rounded-xl p-3">
                <strong className="block font-semibold text-white">2. Lançamento Global Simultâneo</strong>
                Todos os países recebem o acesso exatamente no mesmo minuto (geralmente 01:00 UTC ou 14:00 BRT). O site detecta isso automaticamente na ficha de cada jogo.
              </div>
              <div className="liquid-glass-subtle rounded-xl p-3">
                <strong className="block font-semibold text-white">
                  3. Acesso Antecipado (Edições Deluxe/Premium)
                </strong>
                Algumas edições especiais liberam de 2 a 5 dias antes da edição padrão. O comparador de edições na página de cada jogo identifica automaticamente o Acesso Antecipado, preços, descontos e pontos Rewards — e permite alternar direto para a edição desejada.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ icon: Icon, eyebrow, title, actionLabel, onAction }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2.5 sm:gap-3">
      <div>
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45 sm:text-[11px] sm:tracking-[0.16em]">
          <Icon className="h-3 w-3 text-xbox-neon sm:h-3.5 sm:w-3.5" />
          {eyebrow}
        </span>
        <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-white sm:mt-1 sm:text-3xl">
          {title}
        </h2>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="liquid-glass-subtle inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white sm:px-4 sm:py-2 sm:text-xs"
        >
          <span>{actionLabel}</span>
          <ArrowRight className="h-3 w-3 text-white/50 sm:h-3.5 sm:w-3.5" />
        </button>
      )}
    </div>
  );
}

function PosterRailSkeleton({ count = 6 }) {
  return (
    <div className="mt-4 flex gap-3 overflow-hidden sm:mt-5 sm:gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="aspect-[3/4] w-[152px] shrink-0 animate-pulse rounded-2xl border border-white/[0.07] bg-[#141a16] sm:w-[205px] lg:w-[225px]"
        />
      ))}
    </div>
  );
}

function PosterGridSkeleton({ count = 10 }) {
  return (
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="aspect-[3/4] animate-pulse rounded-2xl border border-white/[0.07] bg-[#141a16]"
        />
      ))}
    </div>
  );
}

function EditorialSkeleton({ count = 6, columns = 2 }) {
  const cls =
    columns === 3
      ? 'mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3'
      : 'mt-5 grid grid-cols-1 gap-4 md:grid-cols-2';
  return (
    <div className={cls}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="flex h-36 animate-pulse gap-3.5 rounded-2xl border border-white/[0.07] bg-[#141a16] p-3.5"
        >
          <div className="h-full w-24 shrink-0 rounded-xl bg-white/[0.06]" />
          <div className="flex-1 space-y-2.5 py-2">
            <div className="h-3 w-1/2 rounded-full bg-white/10" />
            <div className="h-4 w-4/5 rounded-lg bg-white/10" />
            <div className="h-3 w-1/3 rounded-full bg-white/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function CardsSkeleton({ count = 8 }) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="aspect-[16/10] animate-pulse rounded-2xl border border-white/[0.07] bg-[#141a16]"
        />
      ))}
    </div>
  );
}

function TimelineSkeleton() {
  return (
    <div className="mt-5 space-y-6">
      <div className="flex gap-2 overflow-hidden rounded-2xl border border-white/[0.07] bg-[#141a16]/70 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 w-24 shrink-0 animate-pulse rounded-full bg-white/[0.07]" />
        ))}
      </div>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-white/[0.08]" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-white/[0.06]" />
        </div>
        <CardsSkeleton count={4} />
      </div>
    </div>
  );
}

function EmptyStrip({ text, actionLabel = null, onAction = null }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#141a16]/80 p-5 text-sm text-neutral-300/75">
      <div className="flex items-center gap-2.5">
        <Clock className="h-4 w-4 shrink-0 text-neutral-400" />
        <span>{text}</span>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="liquid-glass-subtle rounded-full border border-xbox-neon/35 bg-xbox-green/20 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-xbox-neon/60 hover:bg-xbox-green/35"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
