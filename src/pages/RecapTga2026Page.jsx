import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUp,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  ExternalLink,
  Gamepad2,
  ListChecks,
  Play,
  Search,
  Share2,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import PortalHeader from '../components/PortalHeader.jsx';
import PortalFooter from '../components/PortalFooter.jsx';
import {
  ANNOUNCEMENT_CATEGORIES,
  RECAP_META,
  TGA_ANNOUNCEMENTS,
  TGA_WINNER_CATEGORIES,
} from '../data/recapTga2026.js';

function normalizeText(value = '') {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function YouTubeTrailerPlayer({ videoId, title }) {
  const [playing, setPlaying] = useState(false);
  const [isFallbackThumb, setIsFallbackThumb] = useState(false);
  const thumbSrc = isFallbackThumb
    ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
    : `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
  const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

  const fallbackToHq = () => {
    setIsFallbackThumb(true);
  };

  return (
    <div className="mt-4">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050706] shadow-[0_18px_40px_-20px_rgba(0,0,0,0.85)]">
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full border-0"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Reproduzir trailer: ${title}`}
            className="group relative block h-full w-full overflow-hidden text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-xbox-neon"
          >
            <img
              src={thumbSrc}
              alt={title}
              loading="lazy"
              decoding="async"
              onError={fallbackToHq}
              onLoad={(e) => {
                if (!isFallbackThumb && e.currentTarget.naturalWidth <= 120) {
                  fallbackToHq();
                }
              }}
              className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out ${
                isFallbackThumb
                  ? 'scale-[1.34] group-hover:scale-[1.38]'
                  : 'scale-100 group-hover:scale-[1.03]'
              }`}
            />

            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-black/10 transition-opacity duration-300 group-hover:via-black/10" />

            {/* Botão Play Liquid Glass perfeitamente centralizado */}
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white shadow-[0_12px_36px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-xbox-neon/60 group-hover:bg-xbox-green/90 group-hover:shadow-[0_0_32px_rgba(74,222,128,0.45)] sm:h-[72px] sm:w-[72px]">
                <Play className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" />
              </span>
            </div>

            {/* Rodapé interno do preview */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 p-3.5 sm:p-4">
              <span className="line-clamp-1 font-sans text-xs font-medium text-white/90 drop-shadow sm:text-sm">
                {title}
              </span>
              <span className="shrink-0 rounded-full border border-white/15 bg-black/60 px-2.5 py-1 font-mono text-[10px] font-medium text-white/85 backdrop-blur-md">
                Assistir trailer
              </span>
            </div>
          </button>
        )}
      </div>

      <div className="mt-2 flex items-center justify-start px-0.5 text-xs text-white/45 sm:justify-end">
        <a
          href={watchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1 font-medium text-white/60 transition hover:text-xbox-neon"
        >
          <span>Abrir no YouTube</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}

function XPostEmbed({ tweetId, title }) {
  const postUrl = `https://x.com/i/status/${tweetId}`;
  const embedSrc = `https://platform.twitter.com/embed/Tweet.html?dnt=true&theme=dark&lang=pt&id=${tweetId}`;

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#0d1110]">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] bg-white/[0.02] px-4 py-2.5">
        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-white/55">
          Publicação oficial no X
        </span>
        <a
          href={postUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-xbox-neon/90 transition hover:text-xbox-neon"
        >
          <span>Abrir no X</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <div className="flex justify-center bg-[#0d1110] px-2 py-3 sm:px-4">
        <iframe
          src={embedSrc}
          title={title}
          loading="lazy"
          className="h-[520px] w-full max-w-[550px] rounded-xl border-0 bg-transparent sm:h-[560px]"
          allowFullScreen
        />
      </div>
    </div>
  );
}

function AnnouncementCard({ item }) {
  const orderCode = String(item.order).padStart(2, '0');

  return (
    <section
      id={`anuncio-${item.order}`}
      className={`liquid-glass rounded-3xl p-5 transition-colors duration-200 hover:border-white/15 sm:p-6 lg:p-7 ${
        item.gamePassDayOne ? 'border-xbox-neon/25' : ''
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white/65">
          #{orderCode}
        </span>

        {item.gamePassDayOne && (
          <span className="inline-flex items-center gap-1 rounded-full border border-xbox-neon/35 bg-xbox-green/25 px-2.5 py-0.5 text-[11px] font-semibold text-xbox-neon">
            <Gamepad2 className="h-3 w-3" />
            Game Pass Day One
          </span>
        )}

        {item.badge && (
          <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-white/75">
            {item.badge}
          </span>
        )}

        {item.highlight && !item.gamePassDayOne && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/25 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
            <Sparkles className="h-3 w-3" />
            Destaque
          </span>
        )}

        {item.releaseLabel && (
          <span className="ml-auto inline-flex items-center rounded-full border border-white/[0.08] bg-black/30 px-2.5 py-0.5 font-mono text-[11px] text-white/70">
            {item.releaseLabel}
          </span>
        )}
      </div>

      <h3 className="mt-3 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
        {item.title}
      </h3>

      <p className="mt-2.5 font-sans text-[15px] leading-relaxed text-white/80 sm:text-base">
        {item.description}
      </p>

      {item.media.type === 'youtube' ? (
        <YouTubeTrailerPlayer videoId={item.media.id} title={item.media.title} />
      ) : (
        <XPostEmbed tweetId={item.media.id} title={item.media.title} />
      )}
    </section>
  );
}

function WinnerCategoryCard({ item, index, expanded, onToggle }) {
  const indexLabel = String(index + 1).padStart(2, '0');
  const isGoty = Boolean(item.featured);

  return (
    <div
      className={`rounded-2xl p-4 transition-colors duration-200 ${
        isGoty
          ? 'border border-amber-400/35 bg-linear-to-br from-amber-400/[0.12] via-white/[0.04] to-transparent shadow-[0_18px_40px_-20px_rgba(245,158,11,0.3)] backdrop-blur-xl'
          : 'liquid-glass hover:border-white/15'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p
            className={`font-sans text-[11px] font-bold uppercase tracking-[0.12em] ${
              isGoty ? 'text-amber-300' : 'text-xbox-neon/90'
            }`}
          >
            {item.category}
          </p>
          {item.sponsor && (
            <p className="mt-0.5 text-[10px] font-medium text-white/40">{item.sponsor}</p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
            isGoty
              ? 'border border-amber-300/35 bg-amber-400/15 text-amber-200'
              : 'border border-white/[0.08] bg-white/[0.04] text-white/45'
          }`}
        >
          {isGoty ? 'GOTY' : indexLabel}
        </span>
      </div>

      {/* Vencedor em destaque */}
      <div className="mt-3 flex items-start gap-2.5">
        <span
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border ${
            isGoty
              ? 'border-amber-300/40 bg-amber-400/20 text-amber-300'
              : 'border-amber-400/20 bg-amber-400/10 text-amber-300/90'
          }`}
        >
          <Trophy className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <p className="font-display text-[15px] font-bold leading-snug text-white">
            {item.winner.name}
          </p>
          {item.winner.studio && (
            <p className="mt-0.5 text-xs text-white/55">{item.winner.studio}</p>
          )}
        </div>
      </div>

      {/* Controle para expandir/recolher os indicados */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="mt-3 flex w-full items-center justify-between border-t border-white/[0.07] pt-2.5 text-[11px] font-medium text-white/50 transition hover:text-white/85"
      >
        <span>
          {expanded
            ? 'Ocultar indicados'
            : `Ver todos os ${item.nominees.length} indicados`}
        </span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.05] pt-2.5">
          {item.nominees.map((nom) => (
            <li
              key={`${item.id}-${nom.name}-${nom.studio || ''}`}
              className={`flex items-start justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs ${
                nom.winner
                  ? isGoty
                    ? 'border border-amber-300/25 bg-amber-400/10 text-white'
                    : 'border border-xbox-neon/25 bg-xbox-green/15 text-white'
                  : 'text-white/65'
              }`}
            >
              <div className="min-w-0">
                <span className={nom.winner ? 'font-semibold text-white' : 'font-normal'}>
                  {nom.name}
                </span>
                {nom.studio && (
                  <span className="block text-[11px] text-white/45">{nom.studio}</span>
                )}
              </div>
              {nom.winner && (
                <span
                  className={`mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
                    isGoty
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'bg-xbox-neon/15 text-xbox-neon'
                  }`}
                >
                  Vencedor
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RecapTga2026Page() {
  const [mobileTab, setMobileTab] = useState('timeline');
  const [announcementQuery, setAnnouncementQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [winnerQuery, setWinnerQuery] = useState('');
  const [showAllNominees, setShowAllNominees] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState(() => ({ goty: true }));
  const [copiedLink, setCopiedLink] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const prevTitle = document.title;
    const gotyName = TGA_WINNER_CATEGORIES[0]?.winner?.name || 'Grand Theft Auto VI';
    const gotyCount = RECAP_META.topWinners?.[0]?.count || 8;
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://xbox.paganini.dev';
    const canonicalUrl = `${origin}/recapTGA2026`;
    const ogImage = `${origin}/api/og?page=recap-tga-2026`;
    const pageTitle = 'The Game Awards 2026: Todos os anúncios, trailers e vencedores · Quando Lança?';
    const pageDescription = `Recap completo em português do The Game Awards 2026: ${gotyName} venceu o Jogo do Ano (${gotyCount} prêmios). Veja os ${TGA_ANNOUNCEMENTS.length} anúncios e trailers do palco e a lista oficial das ${TGA_WINNER_CATEGORIES.length} categorias premiadas.`;

    document.title = pageTitle;

    const restores = [];
    const setMetaTag = (attr, key, value) => {
      const selector = `meta[${attr}="${key}"]`;
      let el = document.head.querySelector(selector);
      if (el) {
        const prev = el.getAttribute('content');
        restores.push(() => {
          if (prev === null) el.removeAttribute('content');
          else el.setAttribute('content', prev);
        });
      } else {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
        restores.push(() => el.remove());
      }
      el.setAttribute('content', value);
    };

    setMetaTag('name', 'description', pageDescription);
    setMetaTag('property', 'og:type', 'article');
    setMetaTag('property', 'article:published_time', `${RECAP_META.publishedAt || '2026-12-11'}T00:00:00-03:00`);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:title', pageTitle);
    setMetaTag('property', 'og:description', pageDescription);
    setMetaTag('property', 'og:image', ogImage);
    setMetaTag('name', 'twitter:title', pageTitle);
    setMetaTag('name', 'twitter:description', pageDescription);
    setMetaTag('name', 'twitter:image', ogImage);

    let canonicalEl = document.head.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      const prevHref = canonicalEl.getAttribute('href');
      restores.push(() => {
        if (prevHref === null) canonicalEl.removeAttribute('href');
        else canonicalEl.setAttribute('href', prevHref);
      });
    } else {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
      restores.push(() => canonicalEl.remove());
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    return () => {
      document.title = prevTitle || 'Quando Lança?';
      for (let i = restores.length - 1; i >= 0; i -= 1) {
        restores[i]();
      }
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 900);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = {
      all: TGA_ANNOUNCEMENTS.length,
      highlight: 0,
      game: 0,
      dlc: 0,
      media: 0,
    };
    for (const item of TGA_ANNOUNCEMENTS) {
      if (item.highlight) counts.highlight += 1;
      if (counts[item.category] !== undefined) counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredAnnouncements = useMemo(() => {
    const q = normalizeText(announcementQuery.trim());
    return TGA_ANNOUNCEMENTS.filter((item) => {
      if (activeCategory === 'highlight' && !item.highlight) return false;
      if (activeCategory !== 'all' && activeCategory !== 'highlight' && item.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const haystack = normalizeText(
        `${item.title} ${item.description} ${item.releaseLabel || ''} ${item.badge || ''} ${
          item.gamePassDayOne ? 'xbox game pass day one' : ''
        } ${item.media.title}`
      );
      return haystack.includes(q);
    });
  }, [announcementQuery, activeCategory]);

  const filteredWinners = useMemo(() => {
    const q = normalizeText(winnerQuery.trim());
    if (!q) return TGA_WINNER_CATEGORIES;
    return TGA_WINNER_CATEGORIES.filter((cat) => {
      const nomineesText = cat.nominees
        .map((n) => `${n.name} ${n.studio || ''}`)
        .join(' ');
      const haystack = normalizeText(
        `${cat.category} ${cat.originalCategory} ${cat.winner.name} ${cat.winner.studio || ''} ${nomineesText}`
      );
      return haystack.includes(q);
    });
  }, [winnerQuery]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2400);
    } catch {
      // Ignora erro caso área de transferência esteja indisponível
    }
  };

  const toggleCategory = (id) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [id]: !(showAllNominees ? prev[id] !== false : Boolean(prev[id])),
    }));
  };

  const handleToggleAllNominees = () => {
    const next = !showAllNominees;
    setShowAllNominees(next);
    setExpandedCategories(next ? {} : { goty: true });
  };

  const handleMobileTabChange = (tab) => {
    setMobileTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToWinners = () => {
    setMobileTab('winners');
    const el = document.getElementById('vencedores');
    if (el && window.innerWidth >= 1024) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-xbox-bg text-neutral-100">
      {/* Atmosfera de fundo sutil (radial-gradient sem blur pesado para preservar VRAM no iOS Safari) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div
          className="absolute -left-32 top-0 h-[38rem] w-[38rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(16, 124, 16, 0.14) 0%, rgba(16, 124, 16, 0) 70%)',
          }}
        />
        <div
          className="absolute -right-24 top-12 h-[36rem] w-[36rem] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(245, 158, 11, 0.085) 0%, rgba(245, 158, 11, 0) 70%)',
          }}
        />
        <div className="absolute inset-0 bg-grid opacity-[0.03]" />
      </div>

      <PortalHeader activeSection="" hideTgaBanner />

      <main className="relative z-10 mx-auto w-full min-w-0 max-w-[1480px] flex-1 px-4 pt-5 sm:px-6 sm:pt-7 lg:px-10 lg:pt-8">
        {/* Seletor Mobile (Timeline dos eventos vs. Vencedores do prêmio) */}
        <div className="sticky top-[96px] z-30 mb-5 sm:top-[108px] lg:hidden">
          <div
            role="tablist"
            aria-label="Alternar entre timeline de anúncios e vencedores do prêmio"
            className="liquid-glass-menu grid grid-cols-2 gap-1 rounded-2xl p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'timeline'}
              onClick={() => handleMobileTabChange('timeline')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                mobileTab === 'timeline'
                  ? 'bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                  : 'text-white/55 hover:bg-white/[0.04] hover:text-white/85'
              }`}
            >
              <Clapperboard
                className={`h-3.5 w-3.5 shrink-0 ${
                  mobileTab === 'timeline' ? 'text-xbox-neon' : 'text-white/45'
                }`}
              />
              <span>Timeline</span>
              <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                {TGA_ANNOUNCEMENTS.length}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === 'winners'}
              onClick={() => handleMobileTabChange('winners')}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                mobileTab === 'winners'
                  ? 'bg-amber-400/15 text-amber-100 shadow-[inset_0_1px_0_rgba(252,211,77,0.28)]'
                  : 'text-white/55 hover:bg-white/[0.04] hover:text-white/85'
              }`}
            >
              <Trophy
                className={`h-3.5 w-3.5 shrink-0 ${
                  mobileTab === 'winners' ? 'text-amber-300' : 'text-white/45'
                }`}
              />
              <span>Vencedores</span>
              <span className="rounded-full bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] text-white/70">
                {TGA_WINNER_CATEGORIES.length}
              </span>
            </button>
          </div>
        </div>

        {/* Layout principal: Postagem ampla (trailers.txt) à esquerda + Sidebar de vencedores (winners.txt) à direita */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_370px] xl:grid-cols-[minmax(0,1fr)_410px]">
          {/* COLUNA PRINCIPAL (LARGURA MAIOR) — TRAILERS E ANÚNCIOS */}
          <article className={`min-w-0 ${mobileTab === 'timeline' ? 'block' : 'hidden lg:block'}`}>
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-xbox-neon">
                  <Clapperboard className="h-3.5 w-3.5" />
                  <span>Linha do tempo do palco</span>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="whitespace-nowrap font-mono text-xs text-white/45">
                    {filteredAnnouncements.length} de {TGA_ANNOUNCEMENTS.length} anúncios
                  </span>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="liquid-glass-subtle inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium text-white/75 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-xbox-neon" />
                        <span className="text-xbox-neon">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="h-3.5 w-3.5 text-white/50" />
                        <span>Compartilhar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <h1 className="mt-2 w-full font-display text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.1rem]">
                Tudo o que foi anunciado no The Game Awards 2026
              </h1>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-white/65 sm:text-[15px]">
              {RECAP_META.trailersIntro}
            </p>

            {/* Barra de filtro e busca da postagem */}
            <div className="liquid-glass mt-5 rounded-2xl p-3.5 sm:p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={announcementQuery}
                    onChange={(e) => setAnnouncementQuery(e.target.value)}
                    placeholder="Filtrar anúncios (ex.: BioShock, Witcher, 2027)…"
                    aria-label="Filtrar anúncios e trailers do The Game Awards 2026"
                    className="w-full rounded-xl border border-white/[0.08] bg-black/35 py-2.5 pl-10 pr-9 text-sm text-white placeholder:text-white/35 focus:border-xbox-neon/45 focus:outline-none"
                  />
                  {announcementQuery && (
                    <button
                      type="button"
                      onClick={() => setAnnouncementQuery('')}
                      aria-label="Limpar busca de anúncios"
                      className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto rounded-xl border border-white/[0.07] bg-black/25 p-1">
                  {ANNOUNCEMENT_CATEGORIES.map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]'
                            : 'text-white/55 hover:bg-white/[0.05] hover:text-white/90'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span className="ml-1.5 font-mono text-[10px] text-white/45">
                          {categoryCounts[cat.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cards dos 57 anúncios */}
            <div className="mt-6 space-y-6">
              {filteredAnnouncements.length > 0 ? (
                filteredAnnouncements.map((item) => <AnnouncementCard key={item.order} item={item} />)
              ) : (
                <div className="liquid-glass rounded-3xl p-8 text-center">
                  <p className="font-display text-lg font-semibold text-white">
                    Nenhum anúncio encontrado para esse filtro
                  </p>
                  <p className="mt-1 text-sm text-white/55">
                    Tente buscar por outro termo ou volte para visualizar todos os 57 anúncios.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAnnouncementQuery('');
                      setActiveCategory('all');
                    }}
                    className="liquid-glass-subtle mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-white/20 hover:text-white"
                  >
                    Limpar filtros
                  </button>
                </div>
              )}
            </div>

            {/* Fechamento editorial do artigo */}
            <div className="mt-8 rounded-3xl border border-amber-400/25 bg-linear-to-br from-amber-400/[0.09] via-white/[0.03] to-xbox-green/[0.08] p-6 backdrop-blur-xl sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/35 bg-amber-400/15 text-amber-300">
                    <Trophy className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                      Encerramento da cerimônia
                    </p>
                    <p className="mt-1 font-display text-base font-semibold leading-relaxed text-white sm:text-lg">
                      {RECAP_META.trailersClosing}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleMobileTabChange('winners')}
                    className="liquid-glass-subtle inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-amber-200 transition hover:border-amber-300/35 hover:bg-amber-400/10 lg:hidden"
                  >
                    <Trophy className="h-3.5 w-3.5 text-amber-300" />
                    <span>Ver vencedores ({TGA_WINNER_CATEGORIES.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={scrollToTop}
                    className="liquid-glass-subtle inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white/85 transition hover:border-white/25 hover:text-white"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                    <span>Voltar ao topo</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* SIDEBAR DIREITA — LISTA COMPLETA DOS VENCEDORES, UM ABAIXO DO OUTRO */}
          <aside
            id="vencedores"
            className={`min-w-0 scroll-mt-28 flex-col gap-4 ${
              mobileTab === 'winners' ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {/* Cabeçalho e resumo dos vencedores */}
            <div className="liquid-glass rounded-3xl p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  Lista Oficial de Vencedores
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-white/60">
                  {TGA_WINNER_CATEGORIES.length} prêmios
                </span>
              </div>

              <h2 className="mt-2 font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
                Vencedores do TGA 2026
              </h2>

              <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-white/65 sm:text-[13px]">
                {RECAP_META.winnersSummary.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>

              {/* Placar dos maiores vencedores */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {RECAP_META.topWinners.map((entry) => (
                  <div
                    key={entry.title}
                    className="liquid-glass-subtle rounded-xl p-2.5 text-center"
                  >
                    <p className="font-mono text-lg font-bold text-amber-300">{entry.count}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-tight text-white/85">
                      {entry.title}
                    </p>
                  </div>
                ))}
              </div>

              {/* Busca e controle de indicados da sidebar */}
              <div className="mt-4 space-y-2.5 border-t border-white/[0.07] pt-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
                  <input
                    type="text"
                    value={winnerQuery}
                    onChange={(e) => setWinnerQuery(e.target.value)}
                    placeholder="Buscar categoria, vencedor ou indicado…"
                    aria-label="Filtrar lista de vencedores do The Game Awards 2026"
                    className="w-full rounded-xl border border-white/[0.08] bg-black/35 py-2 pl-9 pr-8 text-xs text-white placeholder:text-white/35 focus:border-amber-300/45 focus:outline-none"
                  />
                  {winnerQuery && (
                    <button
                      type="button"
                      onClick={() => setWinnerQuery('')}
                      aria-label="Limpar busca de vencedores"
                      className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-white/50 transition hover:bg-white/10 hover:text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleToggleAllNominees}
                  className="liquid-glass-subtle flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-white/75 transition hover:border-white/20 hover:text-white"
                >
                  <ListChecks className="h-3.5 w-3.5 text-xbox-neon" />
                  <span>
                    {showAllNominees
                      ? 'Recolher listas de indicados'
                      : 'Expandir todos os indicados'}
                  </span>
                </button>
              </div>
            </div>

            {/* Cards das 30 categorias — um abaixo do outro */}
            <div className="space-y-3">
              {filteredWinners.length > 0 ? (
                filteredWinners.map((cat) => {
                  const originalIndex = TGA_WINNER_CATEGORIES.findIndex((c) => c.id === cat.id);
                  const isSearching = Boolean(winnerQuery.trim());
                  const isExpanded = isSearching
                    ? true
                    : showAllNominees
                    ? expandedCategories[cat.id] !== false
                    : Boolean(expandedCategories[cat.id]);

                  return (
                    <WinnerCategoryCard
                      key={cat.id}
                      item={cat}
                      index={originalIndex}
                      expanded={isExpanded}
                      onToggle={() => toggleCategory(cat.id)}
                    />
                  );
                })
              ) : (
                <div className="liquid-glass rounded-2xl p-6 text-center">
                  <p className="text-sm font-semibold text-white">
                    Nenhuma categoria encontrada
                  </p>
                  <button
                    type="button"
                    onClick={() => setWinnerQuery('')}
                    className="mt-2 text-xs font-medium text-xbox-neon hover:underline"
                  >
                    Mostrar todas as categorias
                  </button>
                </div>
              )}
            </div>

            {/* Card compacto que acompanha o restante da leitura no desktop */}
            <div className="liquid-glass rounded-2xl p-4 lg:sticky lg:top-24">
              <p className="font-sans text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
                Resumo da Premiação
              </p>
              <ul className="mt-2.5 space-y-2">
                {RECAP_META.topWinners.map((entry) => (
                  <li
                    key={entry.title}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-bold text-white">
                        {entry.title}
                      </p>
                      <p className="truncate text-[11px] text-white/45">{entry.note}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-amber-400/25 bg-amber-400/12 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                      {entry.count}x
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleMobileTabChange('timeline')}
                  className="liquid-glass-subtle rounded-xl px-2.5 py-2 text-[11px] font-medium text-xbox-neon transition hover:border-xbox-neon/35 hover:bg-xbox-green/15 lg:hidden"
                >
                  Ver timeline ({TGA_ANNOUNCEMENTS.length})
                </button>
                <button
                  type="button"
                  onClick={scrollToWinners}
                  className="liquid-glass-subtle hidden rounded-xl px-2.5 py-2 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white lg:block"
                >
                  Topo vencedores
                </button>
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="liquid-glass-subtle rounded-xl px-2.5 py-2 text-[11px] font-medium text-white/75 transition hover:border-white/20 hover:text-white"
                >
                  Topo do post
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Botão flutuante para voltar ao topo */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Voltar ao topo da página"
          className="liquid-glass-modal fixed bottom-5 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition hover:border-xbox-neon/45 hover:text-xbox-neon sm:bottom-7 sm:right-7"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}

      <PortalFooter />
    </div>
  );
}
