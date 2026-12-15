import { useEffect, useState } from 'react';
import {
  ArrowUp,
  Calendar,
  CalendarDays,
  Clock,
  Flame,
  Gamepad2,
} from 'lucide-react';
import GamePortalCard from './GamePortalCard.jsx';

function scrollToAnchor(anchorId) {
  if (!anchorId || typeof document === 'undefined') return;
  const el = document.getElementById(anchorId);
  if (!el) return;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({
    behavior: reducedMotion ? 'auto' : 'smooth',
    block: 'start',
  });
}

function formatCountLabel(count) {
  return `${count} ${count === 1 ? 'título' : 'títulos'}`;
}

export default function ReleasesTimeline({
  timeline,
  nowMs = Date.now(),
  topAnchorId = 'releases-toolbar',
}) {
  const { groups = [], thisWeek = null, months = [], tba = null } = timeline || {};
  const [activeAnchorId, setActiveAnchorId] = useState(() => groups[0]?.anchorId || null);

  useEffect(() => {
    setActiveAnchorId((prev) => {
      if (prev && groups.some((g) => g.anchorId === prev)) return prev;
      return groups[0]?.anchorId || null;
    });
  }, [groups]);

  // Mantém o atalho do mês ativo sincronizado conforme o usuário rola a página
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || groups.length <= 1) return undefined;

    const elements = groups
      .map((g) => document.getElementById(g.anchorId))
      .filter(Boolean);
    if (!elements.length) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveAnchorId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-120px 0px -60% 0px',
        threshold: 0,
      }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [groups]);

  if (!groups.length) return null;

  const railGroups = [...months, ...(tba ? [tba] : [])];

  return (
    <div className="mt-5 space-y-8 sm:mt-6 sm:space-y-10">
      {/* Barra de atalhos rápidos por semana/mês */}
      {groups.length > 1 && (
        <nav
          aria-label="Atalhos por mês na linha do tempo"
          className="liquid-glass rounded-2xl p-2.5 sm:p-3"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <span className="inline-flex shrink-0 items-center gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/45 sm:text-[11px]">
              <CalendarDays className="h-3.5 w-3.5 text-xbox-neon" />
              <span>Ir para:</span>
            </span>

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
              {groups.map((group) => {
                const isActive = activeAnchorId === group.anchorId;
                const isWeek = group.kind === 'week';
                const isTba = group.kind === 'tba';

                let pillClasses =
                  'border-white/[0.08] bg-white/[0.03] text-white/70 hover:border-white/20 hover:bg-white/[0.08] hover:text-white';
                if (isWeek) {
                  pillClasses = isActive
                    ? 'border-xbox-neon/55 bg-xbox-green/30 text-white shadow-[0_0_16px_-4px_rgba(74,222,128,0.5)]'
                    : 'border-xbox-neon/30 bg-xbox-green/15 text-xbox-mint hover:border-xbox-neon/50 hover:bg-xbox-green/25 hover:text-white';
                } else if (isActive) {
                  pillClasses =
                    'border-white/25 bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]';
                }

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => {
                      setActiveAnchorId(group.anchorId);
                      scrollToAnchor(group.anchorId);
                    }}
                    title={
                      group.gamePassCount > 0
                        ? `${group.label} · ${formatCountLabel(group.count)} (${group.gamePassCount} Day One no Game Pass)`
                        : `${group.label} · ${formatCountLabel(group.count)}`
                    }
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition ${pillClasses}`}
                  >
                    {isWeek && <Flame className="h-3 w-3 text-xbox-neon" />}
                    {isTba && <Clock className="h-3 w-3 text-white/45" />}
                    <span>{group.shortLabel}</span>
                    {group.gamePassCount > 0 && !isWeek && (
                      <Gamepad2
                        className="h-3 w-3 text-xbox-neon"
                        aria-label={`${group.gamePassCount} Day One no Game Pass`}
                      />
                    )}
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                        isWeek
                          ? 'bg-black/35 text-xbox-mint'
                          : isActive
                          ? 'bg-black/35 text-white/90'
                          : 'bg-white/[0.06] text-white/50'
                      }`}
                    >
                      {group.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </nav>
      )}

      {/* Bloco de Destaque: Lança esta semana */}
      {thisWeek && (
        <section
          id={thisWeek.anchorId}
          className="relative scroll-mt-36 overflow-hidden rounded-3xl border border-xbox-neon/25 bg-linear-to-br from-xbox-green/[0.14] via-[#101813]/90 to-[#0c100e]/95 p-4 shadow-[0_24px_56px_-26px_rgba(16,124,16,0.45)] sm:p-6 lg:scroll-mt-28"
        >
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full"
            style={{
              background: 'radial-gradient(circle, rgba(74, 222, 128, 0.16) 0%, rgba(74, 222, 128, 0) 70%)',
            }}
          />

          <div className="relative z-10 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-xbox-neon opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-xbox-neon" />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-xbox-mint sm:text-[11px]">
                  Destaque · {thisWeek.subtitle}
                </span>
              </div>
              <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                {thisWeek.label}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {thisWeek.gamePassCount > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-xbox-neon/35 bg-xbox-green/25 px-3 py-1 text-[11px] font-semibold text-xbox-mint">
                  <Gamepad2 className="h-3.5 w-3.5 text-xbox-lime" />
                  <span>
                    {thisWeek.gamePassCount} Day One no Game Pass
                  </span>
                </span>
              )}
              <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 font-mono text-xs text-white/80">
                {formatCountLabel(thisWeek.count)}
              </span>
            </div>
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-1 gap-3.5 sm:mt-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            {thisWeek.games.map((g, idx) => (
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
        </section>
      )}

      {/* Linha do Tempo Mensal + Data a anunciar */}
      {railGroups.length > 0 && (
        <div className="relative space-y-10 md:pl-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-[11px] top-3 hidden w-px bg-linear-to-b from-xbox-neon/45 via-white/15 to-transparent md:block"
          />

          {railGroups.map((group, groupIdx) => {
            const isTba = group.kind === 'tba';
            const isFirstMonth = !isTba && groupIdx === 0;

            return (
              <section
                key={group.id}
                id={group.anchorId}
                className="relative scroll-mt-36 lg:scroll-mt-28"
              >
                {/* Nó da linha do tempo (desktop) */}
                <div
                  aria-hidden="true"
                  className={`absolute -left-8 top-1.5 hidden h-6 w-6 items-center justify-center rounded-full border bg-[#0a0e0c] md:flex ${
                    isTba
                      ? 'border-white/15'
                      : isFirstMonth || group.gamePassCount > 0
                      ? 'border-xbox-neon/45 shadow-[0_0_12px_-2px_rgba(74,222,128,0.45)]'
                      : 'border-white/20'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isTba
                        ? 'bg-white/35'
                        : isFirstMonth
                        ? 'bg-xbox-neon'
                        : group.gamePassCount > 0
                        ? 'bg-xbox-mint'
                        : 'bg-white/70'
                    }`}
                  />
                </div>

                {/* Cabeçalho do mês / bloco */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${
                        isTba
                          ? 'border-white/10 bg-white/[0.04] text-white/55'
                          : 'border-white/10 bg-white/[0.05] text-xbox-neon'
                      }`}
                    >
                      {isTba ? <Clock className="h-4 w-4" /> : <Calendar className="h-4 w-4" />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                          {group.label}
                        </h3>
                        {group.subtitle && !isTba && (
                          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/55">
                            {group.subtitle}
                          </span>
                        )}
                      </div>
                      {isTba && group.subtitle && (
                        <p className="text-xs text-white/45">{group.subtitle}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {group.gamePassCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-xbox-neon/30 bg-xbox-green/20 px-2.5 py-1 text-[11px] font-semibold text-xbox-mint">
                        <Gamepad2 className="h-3.5 w-3.5 text-xbox-lime" />
                        <span>{group.gamePassCount} Day One GP</span>
                      </span>
                    )}
                    <span className="liquid-glass-subtle rounded-full px-3 py-1 font-mono text-xs text-white/65">
                      {formatCountLabel(group.count)}
                    </span>
                  </div>
                </div>

                <div className="mb-4 mt-3 h-px bg-linear-to-r from-white/12 via-white/[0.06] to-transparent" />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {group.games.map((g, idx) => (
                    <GamePortalCard
                      key={g.id}
                      game={g}
                      nowMs={nowMs}
                      variant="wide"
                      priority={!thisWeek && groupIdx === 0 && idx < 4}
                      dayOneGamePass={g.inGamePass}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Atalho de retorno para os meses em linhas do tempo extensas */}
      {groups.length >= 3 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => scrollToAnchor(topAnchorId)}
            className="liquid-glass-subtle inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
          >
            <ArrowUp className="h-3.5 w-3.5 text-xbox-neon" />
            <span>Voltar aos atalhos de meses</span>
          </button>
        </div>
      )}
    </div>
  );
}
