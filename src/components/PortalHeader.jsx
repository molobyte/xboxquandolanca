import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Flame,
  Gamepad2,
  LayoutGrid,
  Search,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import XboxLogo from './XboxLogo.jsx';
import SmartSearch from './SmartSearch.jsx';
import { gamePath, navigate, RECAP_TGA_2026_PATH, sectionPath } from '../lib/router.js';

export const PORTAL_NAV_ITEMS = [
  { id: 'geral', label: 'Portal', icon: LayoutGrid },
  { id: 'lancamentos', label: 'Lançamentos', icon: CalendarClock },
  { id: 'ofertas', label: 'Em Alta & Ofertas', icon: Flame },
  { id: 'gamepass', label: 'Game Pass', icon: Gamepad2 },
  { id: 'ferramentas', label: 'Ferramentas', icon: Wrench },
];

const MODAL_QUICK_PICKS = [
  { id: '9P3H4968GRSM', label: 'Grand Theft Auto VI' },
  { id: '9PMN4DGRT1LN', label: 'Fable' },
  { id: '9N431PX143P8', label: 'Forza Horizon 6' },
  { id: '9N4PT8HGCDHQ', label: 'Gears of War: E-Day' },
];

export default function PortalHeader({
  activeSection = 'geral',
  showSearch = false,
  isGamePage = false,
  overlayHero = false,
  hideTgaBanner = false,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!searchModalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSearchModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchModalOpen]);

  // Quando não há barra de busca dedicada no corpo da página, '/' abre o modal de busca rápida.
  useEffect(() => {
    if (showSearch || overlayHero || searchModalOpen) return;
    const onKey = (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable) return;
      e.preventDefault();
      setSearchModalOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSearch, overlayHero, searchModalOpen]);

  const positionClass = overlayHero ? 'fixed inset-x-0 top-0 z-40' : 'sticky top-0 z-40';
  const surfaceClass =
    overlayHero && !scrolled
      ? 'border-b border-transparent bg-linear-to-b from-[#060807]/85 via-[#060807]/40 to-transparent'
      : 'border-b border-white/[0.06] bg-[#080a09]/80 shadow-[0_12px_36px_-18px_rgba(0,0,0,0.85)] backdrop-blur-2xl';

  return (
    <>
      <header className={`${positionClass} transition-all duration-300 ${surfaceClass}`}>
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-2.5 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-10">
          {/* Marca */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="group flex shrink-0 items-center gap-2 rounded-full py-0.5 pr-2 text-left transition hover:opacity-95 sm:gap-2.5 sm:py-1"
            aria-label="Ir para a página inicial do portal"
          >
            {isGamePage && (
              <ArrowLeft className="h-4 w-4 text-white/45 transition group-hover:-translate-x-0.5 group-hover:text-white" />
            )}
            <span className="liquid-glass-subtle flex h-7 w-7 items-center justify-center rounded-xl sm:h-8 sm:w-8">
              <XboxLogo className="h-3.5 w-3.5 text-xbox-neon sm:h-4 sm:w-4" />
            </span>
            <div className={`flex items-center gap-2 ${showSearch ? 'hidden sm:flex' : ''}`}>
              <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
                Quando lança<span className="text-xbox-neon">?</span>
              </span>
            </div>
          </button>

          {/* Navegação Centralizada (Desktop) */}
          <nav
            className="liquid-pill-bar hidden shrink-0 items-center gap-0.5 rounded-full p-1 lg:flex"
            aria-label="Seções do portal"
          >
            {PORTAL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = !isGamePage && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(sectionPath(item.id))}
                  className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 font-sans text-xs font-medium transition-all ${
                    active
                      ? 'bg-white/[0.11] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-white/55 hover:bg-white/[0.04] hover:text-white/90'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-xbox-neon' : 'text-white/40'}`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Ações à Direita: Busca */}
          <div className={`flex min-w-0 items-center gap-2 ${showSearch ? 'flex-1 justify-end' : ''}`}>
            {showSearch ? (
              <div className="w-full min-w-0 max-w-xs sm:max-w-sm lg:max-w-[260px] xl:max-w-[300px]">
                <SmartSearch size="sm" slashShortcut placeholder="Buscar outro jogo…" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSearchModalOpen(true)}
                aria-label="Abrir busca rápida de jogos"
                className="liquid-glass-subtle flex h-8 w-8 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full text-white/75 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white sm:h-9 sm:w-auto sm:px-3"
              >
                <Search className="h-3.5 w-3.5 shrink-0 text-white/55" />
                <span className="hidden text-xs font-medium xl:inline">
                  Buscar jogo
                </span>
                <kbd className="hidden rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-white/45 xl:inline">
                  /
                </kbd>
              </button>
            )}
          </div>
        </div>

        {/* Navegação secundária em telas menores */}
        <div
          className={`border-t border-white/[0.05] lg:hidden ${
            overlayHero && !scrolled ? 'bg-[#060807]/60 backdrop-blur-md' : 'bg-[#080a09]/85'
          }`}
        >
          <div className="no-scrollbar mx-auto flex max-w-[1480px] items-center gap-1 overflow-x-auto px-3.5 py-1.5 sm:gap-1.5 sm:px-6 sm:py-2">
            {PORTAL_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = !isGamePage && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(sectionPath(item.id))}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 font-sans text-[11px] font-medium transition sm:px-3 sm:text-xs ${
                    active
                      ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                      : 'text-white/55 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  <Icon className={`h-3 w-3 ${active ? 'text-xbox-neon' : 'text-white/40'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Barrinha Liquid Glass dourada de destaque do Recap TGA 2026 */}
        {!hideTgaBanner && (
          <a
            href={RECAP_TGA_2026_PATH}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              navigate(RECAP_TGA_2026_PATH);
            }}
            className="liquid-glass-gold-bar group block w-full transition-all duration-200 hover:brightness-110"
          >
            <div className="mx-auto flex max-w-[1480px] items-center justify-center gap-2 px-3.5 py-2 sm:gap-3 sm:px-6 lg:px-10">
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/18 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-200">
                <Trophy className="h-3 w-3 text-amber-300" />
                <span>TGA 2026</span>
              </span>
              <p className="truncate font-sans text-xs font-medium text-amber-50/90 sm:text-[13px]">
                <span className="hidden sm:inline">
                  Veja o recap completo com todos os vencedores e anúncios da TGA 2026
                </span>
                <span className="sm:hidden">Vencedores e anúncios da premiação</span>
              </p>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/35 bg-amber-300/15 px-2.5 py-0.5 font-sans text-[11px] font-semibold text-amber-100 transition group-hover:border-amber-200/55 group-hover:bg-amber-300/25">
                <span>Ver recap</span>
                <ArrowRight className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>
          </a>
        )}
      </header>

      {/* Modal de Busca Rápida (ativado pelo ícone de lupa no topo) */}
      {searchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-md animate-fade-in sm:pt-28"
          onClick={() => setSearchModalOpen(false)}
        >
          <div
            className="liquid-glass-modal w-full max-w-2xl rounded-3xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <span className="font-sans text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">
                  Busca Rápida Microsoft Store BR
                </span>
                <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                  Encontre qualquer jogo ou cole o link da loja
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                aria-label="Fechar busca"
                className="liquid-glass-subtle flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <SmartSearch
              size="lg"
              autoFocus
              onAfterNavigate={() => setSearchModalOpen(false)}
            />

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5">
              <span className="font-sans text-[11px] font-medium text-white/45">
                Em destaque:
              </span>
              {MODAL_QUICK_PICKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSearchModalOpen(false);
                    navigate(gamePath(item.id));
                  }}
                  className="liquid-glass-subtle rounded-full px-3 py-1 text-xs font-medium text-white/75 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
