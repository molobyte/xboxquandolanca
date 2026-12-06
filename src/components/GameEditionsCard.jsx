import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Coins,
  Gamepad2,
  Info,
  Layers,
  Package,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  calcularCashbackRewards,
  calcularPontosRewards,
  formatarPontosRewards,
} from '../lib/rewards.js';
import { formatPrice } from '../lib/priceHistory.js';
import { gamePath, navigate } from '../lib/router.js';

const compactDateFmt = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const intFmt = new Intl.NumberFormat('pt-BR');

const INITIAL_VISIBLE_EDITIONS = 6;
const INITIAL_VISIBLE_ADDONS = 5;

function getTierBadgeClass(item) {
  if (item.isUpgrade) {
    return 'border-amber-400/30 bg-amber-500/15 text-amber-200';
  }
  if (item.isAddon) {
    return 'border-white/10 bg-white/[0.05] text-white/65';
  }
  if (item.tierRank >= 4) {
    return 'border-purple-400/30 bg-purple-500/15 text-purple-200';
  }
  if (item.tierRank === 3) {
    return 'border-amber-400/30 bg-amber-500/15 text-amber-200';
  }
  if (item.tierRank === 2) {
    return 'border-sky-400/30 bg-sky-500/15 text-sky-200';
  }
  if (item.tierRank === 1) {
    return 'border-white/15 bg-white/[0.07] text-white/75';
  }
  return 'border-white/10 bg-white/[0.04] text-white/60';
}

function handleEditionClick(e, id) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  navigate(gamePath(id));
}

export default function GameEditionsCard({ game, relatedData, className = '' }) {
  const editions = relatedData?.editions || [];
  const addons = relatedData?.addons || [];
  const isHubPage = Boolean(relatedData?.isHubPage);

  const hasEditions = editions.length > 0;
  const hasAddons = addons.length > 0;

  const isCurrentInAddons = addons.some((a) => a.isCurrent);
  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState(() =>
    !hasEditions || (isCurrentInAddons && !editions.some((e) => e.isCurrent)) ? 'addons' : 'editions'
  );
  const [expandedList, setExpandedList] = useState(false);

  useEffect(() => {
    setIsOpen(false);
  }, [game?.id]);

  useEffect(() => {
    setActiveView(
      !hasEditions || (isCurrentInAddons && !editions.some((e) => e.isCurrent))
        ? 'addons'
        : 'editions'
    );
    setExpandedList(false);
  }, [game?.id, hasEditions, isCurrentInAddons]);

  // Verifica se existe alguma comparação relevante (outra edição, hub sem preço direto ou DLCs/Upgrades)
  const shouldRender = useMemo(() => {
    if (!relatedData) return false;
    if (hasAddons) return true;
    if (!hasEditions) return false;
    if (isHubPage) return true;
    return editions.length > 1 || !editions[0]?.isCurrent;
  }, [relatedData, hasAddons, hasEditions, isHubPage, editions]);

  // Verifica se faz sentido exibir a data de lançamento em cada linha (pré-venda ou datas distintas entre edições)
  const hasUpcomingOrVariedDates = useMemo(() => {
    const now = Date.now();
    const dates = editions
      .filter((e) => e.releaseDate && !e.releaseTba)
      .map((e) => e.releaseDate);
    if (dates.some((d) => d.getTime() > now)) return true;
    const uniqueDays = new Set(dates.map((d) => d.toISOString().slice(0, 10)));
    return uniqueDays.size > 1;
  }, [editions]);

  const hasPlatformMix = useMemo(() => {
    const hasPc = editions.some((e) => e.isPcOnly);
    const hasConsole = editions.some((e) => !e.isPcOnly);
    return hasPc && hasConsole;
  }, [editions]);

  if (!shouldRender) return null;

  // Destaca melhor oferta superior que a edição padrão (se houver e não for a já aberta)
  const bestPromoOption = editions
    .filter((e) => e.isBetterDealThanBase)
    .sort((a, b) => (a.priceDiffVsBase ?? 0) - (b.priceDiffVsBase ?? 0))[0] || null;

  // Destaca melhor opção de Acesso Antecipado ativa (edição ou upgrade)
  const earlyAccessOption =
    [...editions, ...addons]
      .filter((item) => item.earlyAccessDays > 0)
      .sort((a, b) => b.earlyAccessDays - a.earlyAccessDays || a.price.list - b.price.list)[0] ||
    null;

  const addonsHaveEarlyAccess = addons.some((a) => a.earlyAccessDays > 0);
  const items = activeView === 'addons' && hasAddons ? addons : editions;
  const initialLimit = activeView === 'addons' ? INITIAL_VISIBLE_ADDONS : INITIAL_VISIBLE_EDITIONS;
  const visibleItems = expandedList ? items : items.slice(0, initialLimit);
  const hiddenCount = Math.max(0, items.length - visibleItems.length);

  const totalOptions = editions.length + addons.length;

  const headingTitle =
    hasEditions && hasAddons
      ? 'Edições, Upgrades & DLCs'
      : hasEditions
        ? 'Comparador de Edições'
        : 'Upgrades & DLCs';

  return (
    <section
      aria-labelledby="game-editions-heading"
      className={`liquid-glass animate-fade-in min-w-0 overflow-hidden rounded-2xl ${className}`.trim()}
    >
      {/* Cabeçalho retrátil (começa recolhido para manter a página mais limpa) */}
      <h2 className="m-0">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          aria-expanded={isOpen}
          aria-controls="game-editions-panel"
          className="group flex w-full items-center justify-between gap-2.5 px-4 py-3.5 text-left transition hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-xbox-neon/60 sm:px-5 sm:py-4"
        >
          <span className="flex min-w-0 items-center gap-2">
            {hasEditions ? (
              <Layers className="h-4 w-4 shrink-0 text-xbox-neon" />
            ) : (
              <Package className="h-4 w-4 shrink-0 text-xbox-neon" />
            )}
            <span
              id="game-editions-heading"
              className="truncate font-display text-sm font-semibold tracking-tight text-white sm:text-base"
            >
              {headingTitle}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-2">
            {!isOpen && earlyAccessOption && !earlyAccessOption.isCurrent && (
              <span className="hidden items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-200 sm:inline-flex">
                <Zap className="h-2.5 w-2.5 text-amber-300" />
                <span>-{earlyAccessOption.earlyAccessDays}d</span>
              </span>
            )}

            {!isOpen &&
              !(earlyAccessOption && !earlyAccessOption.isCurrent) &&
              bestPromoOption &&
              !bestPromoOption.isCurrent && (
                <span className="hidden items-center gap-1 rounded-full border border-xbox-neon/35 bg-xbox-neon/15 px-2 py-0.5 text-[10px] font-semibold text-xbox-neon sm:inline-flex">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Melhor oferta</span>
                </span>
              )}

            <span className="liquid-glass-subtle rounded-full px-2.5 py-0.5 font-mono text-[11px] text-white/65">
              {totalOptions} {totalOptions === 1 ? 'opção' : 'opções'}
            </span>

            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04] text-white/65 transition group-hover:border-white/15 group-hover:bg-white/[0.08] group-hover:text-white">
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-xbox-neon' : ''
                }`}
              />
            </span>
          </span>
        </button>
      </h2>

      {isOpen && (
        <div
          id="game-editions-panel"
          className="animate-fade-in border-t border-white/[0.06] px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5 sm:pt-4"
        >
          {/* Alternador entre Edições e DLCs & Upgrades (quando ambos existem) */}
          {hasEditions && hasAddons && (
            <div className="mb-3.5 flex items-center">
              <div className="liquid-pill-bar inline-flex items-center gap-0.5 rounded-full p-0.5 sm:p-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('editions');
                    setExpandedList(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                    activeView === 'editions'
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <span>Edições</span>
                  <span className="font-mono text-[10px] text-white/60">{editions.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveView('addons');
                    setExpandedList(false);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                    activeView === 'addons'
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <span>DLCs &amp; Upgrades</span>
                  <span className="font-mono text-[10px] text-white/60">{addons.length}</span>
                  {addonsHaveEarlyAccess && (
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-amber-300"
                      title="Há upgrade com Acesso Antecipado"
                    />
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Avisos contextuais de alto valor (Hub sem preço direto / Acesso Antecipado / Melhor Oferta) */}
          {(isHubPage || earlyAccessOption || bestPromoOption) && (
            <div className="mb-3.5 space-y-2">
              {isHubPage && hasEditions && (
                <div className="liquid-glass-subtle flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] leading-relaxed text-white/65">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-white/45" />
                  <span>
                    Esta é a página base (hub) sem venda avulsa na loja. Escolha uma edição abaixo para consultar preço, contagem regressiva e Truque da Nova Zelândia exatos.
                  </span>
                </div>
              )}

              {earlyAccessOption &&
                (earlyAccessOption.isCurrent ? (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/[0.14] via-amber-500/[0.06] to-transparent px-3 py-2 text-[11px] leading-relaxed text-amber-100/90">
                    <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    <span>
                      <strong className="font-semibold text-amber-200">
                        Acesso Antecipado ativo (-{earlyAccessOption.earlyAccessDays}d):
                      </strong>{' '}
                      você já está nesta edição — o contador e o Truque da Nova Zelândia ao lado refletem a liberação antecipada em{' '}
                      <strong className="font-mono font-semibold text-white">
                        {compactDateFmt.format(earlyAccessOption.releaseDate)}
                      </strong>
                      .
                    </span>
                  </div>
                ) : (
                  <a
                    href={gamePath(earlyAccessOption.id)}
                    onClick={(e) => handleEditionClick(e, earlyAccessOption.id)}
                    className="group flex items-start justify-between gap-2.5 rounded-xl border border-amber-400/30 bg-gradient-to-r from-amber-500/[0.14] via-amber-500/[0.06] to-transparent px-3 py-2 text-[11px] leading-relaxed text-amber-100/90 transition hover:border-amber-300/45 hover:from-amber-500/[0.2]"
                  >
                    <span className="flex min-w-0 items-start gap-2">
                      <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span>
                        <strong className="font-semibold text-amber-200">
                          Acesso Antecipado (-{earlyAccessOption.earlyAccessDays}d):
                        </strong>{' '}
                        <span className="text-white/90">{earlyAccessOption.title}</span> libera em{' '}
                        <strong className="font-mono font-semibold text-white">
                          {compactDateFmt.format(earlyAccessOption.releaseDate)}
                        </strong>
                        {' — '}combinável com o Truque da Nova Zelândia.
                      </span>
                    </span>
                    <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300/75 transition-transform group-hover:translate-x-0.5" />
                  </a>
                ))}

              {bestPromoOption && !bestPromoOption.isCurrent && (
                <a
                  href={gamePath(bestPromoOption.id)}
                  onClick={(e) => handleEditionClick(e, bestPromoOption.id)}
                  className="group flex items-start justify-between gap-2.5 rounded-xl border border-xbox-neon/35 bg-gradient-to-r from-xbox-green/[0.22] via-xbox-green/[0.09] to-transparent px-3 py-2 text-[11px] leading-relaxed text-xbox-mint transition hover:border-xbox-neon/50 hover:from-xbox-green/[0.3]"
                >
                  <span className="flex min-w-0 items-start gap-2">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-xbox-neon" />
                    <span>
                      <strong className="font-semibold text-xbox-neon">
                        Oferta melhor que a Padrão:
                      </strong>{' '}
                      <span className="text-white">{bestPromoOption.title}</span> está{' '}
                      {bestPromoOption.priceDiffVsBase < 0 ? (
                        <>
                          <strong className="font-mono font-semibold text-white">
                            {formatPrice(Math.abs(bestPromoOption.priceDiffVsBase))} mais barata
                          </strong>{' '}
                          que a edição padrão
                        </>
                      ) : (
                        <>pelo mesmo preço da edição padrão</>
                      )}{' '}
                      ({formatPrice(bestPromoOption.price.list)}).
                    </span>
                  </span>
                  <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-xbox-neon transition-transform group-hover:translate-x-0.5" />
                </a>
              )}
            </div>
          )}

          {/* Lista comparativa de edições / DLCs */}
          <div className="space-y-2">
            {visibleItems.map((item) => (
              <EditionRow
                key={item.id}
                item={item}
                showDate={hasUpcomingOrVariedDates || item.earlyAccessDays > 0}
                showPlatformBadge={hasPlatformMix}
              />
            ))}
          </div>

          {/* Expandir lista longa */}
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setExpandedList(true)}
              className="liquid-glass-subtle mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white/70 transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
            >
              <span>
                Mostrar mais {hiddenCount} {activeView === 'addons' ? 'complementos' : 'edições'}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-xbox-neon" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function EditionRow({ item, showDate, showPlatformBadge }) {
  const isFree = item.price?.list === 0;
  const discounted = item.discountPercent > 0;
  const pontosRewards = item.price?.list > 0 ? calcularPontosRewards(item.price.list) : null;
  const cashbackRows =
    item.price?.list > 0 ? calcularCashbackRewards(item.price.list, item.inGamePass) : null;
  const ultimateCashback = cashbackRows?.find((r) => r.id === 'lvl2_gp_ult') || null;
  const lvl2Cashback = cashbackRows?.find((r) => r.id === 'lvl2') || null;

  const cashbackTooltip = cashbackRows
    ? cashbackRows
        .map((r) => `${r.perfil}: ${intFmt.format(r.pontos)} pts`)
        .join('\n')
    : undefined;

  const rowSurfaceClass = item.isCurrent
    ? 'border border-xbox-neon/40 bg-gradient-to-r from-xbox-green/[0.2] via-xbox-green/[0.08] to-white/[0.02] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]'
    : item.isBetterDealThanBase
      ? 'liquid-glass-subtle !border-xbox-neon/30 hover:!border-xbox-neon/50 hover:bg-xbox-green/[0.09]'
      : item.earlyAccessDays > 0
        ? 'liquid-glass-subtle !border-amber-400/25 hover:!border-amber-300/45 hover:bg-amber-500/[0.07]'
        : 'liquid-glass-subtle hover:border-white/20 hover:bg-white/[0.06]';

  const content = (
    <div className="flex items-start gap-3">
      {/* Mini capa */}
      <div className="relative h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] sm:h-16 sm:w-11">
        {item.cover ? (
          <img
            src={item.cover}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/25">
            <Package className="h-4 w-4" />
          </div>
        )}
      </div>

      {/* Título, selos e comparativo Rewards/Data */}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-white sm:text-[13px]">
              {item.title}
            </h3>

            {/* Selos compactos */}
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {item.isCurrent && (
                <span className="inline-flex items-center gap-1 rounded-full border border-xbox-neon/40 bg-xbox-green/25 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-xbox-neon">
                  <Check className="h-2.5 w-2.5" />
                  Edição atual
                </span>
              )}

              <span
                className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${getTierBadgeClass(
                  item
                )}`}
              >
                {item.tierLabel}
              </span>

              {item.earlyAccessDays > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-200">
                  <Zap className="h-2.5 w-2.5 text-amber-300" />
                  Acesso Antecipado (-{item.earlyAccessDays}d)
                </span>
              )}

              {item.isBetterDealThanBase && (
                <span className="inline-flex items-center gap-1 rounded-full border border-xbox-neon/40 bg-xbox-neon/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-xbox-neon">
                  <Sparkles className="h-2.5 w-2.5" />
                  {item.priceDiffVsBase < 0 ? 'Mais barata que a Padrão' : 'Mesmo preço da Padrão'}
                </span>
              )}

              {item.inGamePass && (
                <span className="inline-flex items-center gap-1 rounded-full border border-xbox-neon/25 bg-xbox-green/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-xbox-mint">
                  <Gamepad2 className="h-2.5 w-2.5 text-xbox-neon" />
                  Game Pass
                </span>
              )}

              {showPlatformBadge && item.isPcOnly && (
                <span className="rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/70">
                  PC
                </span>
              )}
            </div>
          </div>

          {/* Coluna de preço */}
          <div className="shrink-0 text-right">
            {discounted && (
              <div className="flex items-center justify-end gap-1">
                <span className="font-mono text-[10px] text-white/40 line-through">
                  {formatPrice(item.price.msrp)}
                </span>
                <span className="rounded-md bg-xbox-neon/20 px-1 py-0.5 font-mono text-[9px] font-bold text-xbox-neon">
                  -{item.discountPercent}%
                </span>
              </div>
            )}

            <div className="font-display text-sm font-bold tabular-nums tracking-tight text-white sm:text-base">
              {isFree ? 'Gratuito' : formatPrice(item.price.list)}
            </div>

            {!item.isCurrent && (
              <span className="mt-0.5 inline-flex items-center justify-end gap-0.5 text-[10px] font-medium text-white/45 transition group-hover:text-xbox-neon">
                <span>Abrir</span>
                <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            )}
          </div>
        </div>

        {/* Linha inferior comparativa: Rewards, Cashback e Data de liberação */}
        {(pontosRewards || (showDate && item.releaseDate && !item.releaseTba)) && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.05] pt-1.5 text-[10px] text-white/50 sm:text-[11px]">
            {pontosRewards && (
              <span
                className="inline-flex items-center gap-1 whitespace-nowrap"
                title="Pontos Microsoft Rewards estimados para resgatar esta edição via Gift Card"
              >
                <Coins className="h-3 w-3 shrink-0 text-white/40" />
                <span>
                  <strong className="font-mono font-semibold text-white/80">
                    {formatarPontosRewards(pontosRewards)}
                  </strong>{' '}
                  pts Rewards
                </span>
              </span>
            )}

            {ultimateCashback && ultimateCashback.pontos > 0 && (
              <span
                className="inline-flex items-center gap-1 whitespace-nowrap text-white/45"
                title={cashbackTooltip}
              >
                <span>Cashback:</span>
                <strong className="font-mono font-medium text-xbox-mint/90">
                  {lvl2Cashback && lvl2Cashback.pontos !== ultimateCashback.pontos
                    ? `+${intFmt.format(lvl2Cashback.pontos)} a +${intFmt.format(ultimateCashback.pontos)} pts`
                    : `+${intFmt.format(ultimateCashback.pontos)} pts`}
                </strong>
              </span>
            )}

            {showDate && item.releaseDate && !item.releaseTba && (
              <span
                className={`inline-flex items-center gap-1 whitespace-nowrap ${
                  item.earlyAccessDays > 0 ? 'font-medium text-amber-200/90' : 'text-white/45'
                }`}
              >
                <CalendarClock
                  className={`h-3 w-3 shrink-0 ${
                    item.earlyAccessDays > 0 ? 'text-amber-300' : 'text-white/40'
                  }`}
                />
                <span className="font-mono tabular-nums">
                  {compactDateFmt.format(item.releaseDate)}
                </span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );

  if (item.isCurrent) {
    return (
      <div
        aria-current="page"
        className={`rounded-xl p-2.5 sm:p-3 ${rowSurfaceClass}`}
      >
        {content}
      </div>
    );
  }

  return (
    <a
      href={gamePath(item.id)}
      onClick={(e) => handleEditionClick(e, item.id)}
      className={`group block rounded-xl p-2.5 transition sm:p-3 ${rowSurfaceClass}`}
    >
      {content}
    </a>
  );
}
