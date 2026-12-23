// vite-og-plugin.js
// Gera imagens Open Graph dinâmicas (1200x630 PNG) e HTML com meta tags OG/Twitter
// para compartilhamento rico no WhatsApp, Discord, X (Twitter) e Telegram.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { fetchGamePassStatus } from './vite-gamepass-status-plugin.js';
import { fetchPriceHistoryFromDeku } from './vite-price-history-plugin.js';
import { fetchPortalFeed } from './vite-portal-feed-plugin.js';
import {
  RECAP_META,
  TGA_ANNOUNCEMENTS,
  TGA_WINNER_CATEGORIES,
} from './src/data/recapTga2026.js';

const CATALOG = 'https://displaycatalog.mp.microsoft.com/v7.0';
const MARKET = 'BR';
const LANG = 'pt-br';
const BIGID_RE = /^[A-Z0-9]{12}$/i;
const RECAP_TGA_2026_RE = /^recap[-_]?tga[-_]?2026$/i;
const RECAP_TGA_2026_GOTY_ID = '9P3H4968GRSM';
const GAME_PASS_PRODUCT_RE = /CFQ7TTC0(KHS0|K6L8|KGQ8|P85B|K5DJ)/i;

const PNG_CACHE_TTL_MS = 15 * 60 * 1000;
const pngCache = new Map();
const metaCache = new Map();
let cachedFonts = null;

const CATEGORY_PT = {
  'Action & adventure': 'Ação e aventura',
  'Card & board': 'Cartas e tabuleiro',
  Casino: 'Cassino',
  Classics: 'Clássicos',
  Educational: 'Educativo',
  'Family & kids': 'Família e crianças',
  Fighting: 'Luta',
  'Multi-Player Online Battle Arena': 'MOBA',
  Music: 'Música',
  Other: 'Outros',
  Platformer: 'Plataforma',
  'Puzzle & trivia': 'Quebra-cabeça',
  'Racing & flying': 'Corrida e voo',
  'Role playing': 'RPG',
  Shooter: 'Tiro',
  Simulation: 'Simulação',
  Sports: 'Esportes',
  Strategy: 'Estratégia',
  Tools: 'Ferramentas',
  Word: 'Palavras',
};

const shortDateBr = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const fullDateBr = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const dayMonthTimeBr = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const timeBr = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
});

const brlFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

function h(type, props = {}, ...children) {
  const flat = children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false);
  const nextProps = { ...props };
  if (flat.length === 1) {
    nextProps.children = flat[0];
  } else if (flat.length > 1) {
    nextProps.children = flat;
  }
  return { type, props: nextProps };
}

function loadFonts() {
  if (cachedFonts) return cachedFonts;
  const fontsDir = path.join(process.cwd(), 'api', '_fonts');
  cachedFonts = [
    { name: 'Outfit', data: readFileSync(path.join(fontsDir, 'Outfit-700.woff')), weight: 700, style: 'normal' },
    { name: 'Outfit', data: readFileSync(path.join(fontsDir, 'Outfit-800.woff')), weight: 800, style: 'normal' },
    { name: 'Plus Jakarta Sans', data: readFileSync(path.join(fontsDir, 'PlusJakartaSans-500.woff')), weight: 500, style: 'normal' },
    { name: 'Plus Jakarta Sans', data: readFileSync(path.join(fontsDir, 'PlusJakartaSans-600.woff')), weight: 600, style: 'normal' },
    { name: 'Plus Jakarta Sans', data: readFileSync(path.join(fontsDir, 'PlusJakartaSans-700.woff')), weight: 700, style: 'normal' },
    { name: 'JetBrains Mono', data: readFileSync(path.join(fontsDir, 'JetBrainsMono-500.woff')), weight: 500, style: 'normal' },
    { name: 'JetBrains Mono', data: readFileSync(path.join(fontsDir, 'JetBrainsMono-700.woff')), weight: 700, style: 'normal' },
  ];
  return cachedFonts;
}

function imageUrl(uri, { w, h: height, q = 85 } = {}) {
  if (!uri) return null;
  const url = uri.startsWith('//') ? `https:${uri}` : uri;
  const params = new URLSearchParams();
  if (w) params.set('w', w);
  if (height) params.set('h', height);
  if (w || height) params.set('q', q);
  const qs = params.toString();
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
}

function pickImage(images = [], purposes = []) {
  for (const purpose of purposes) {
    const img = images.find((i) => i.ImagePurpose?.toLowerCase() === purpose.toLowerCase());
    if (img?.Uri) return img;
  }
  return null;
}

function slugify(text = '') {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function validDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getUTCFullYear();
  if (year < 1900 || year >= 2099) return null;
  return d;
}

function extractReleaseDate(p) {
  const candidates = [p.MarketProperties?.[0]?.OriginalReleaseDate];
  for (const sku of p.DisplaySkuAvailabilities || []) {
    candidates.push(sku.Sku?.MarketProperties?.[0]?.FirstAvailableDate);
    for (const a of sku.Availabilities || []) {
      candidates.push(a.Properties?.OriginalReleaseDate, a.Properties?.PreOrderReleaseDate);
    }
  }
  for (const c of candidates) {
    const d = validDate(c);
    if (d) return { date: d, tba: false };
  }
  return { date: null, tba: true };
}

function extractPrice(p) {
  for (const sku of p.DisplaySkuAvailabilities || []) {
    for (const a of sku.Availabilities || []) {
      if (!a.Actions?.includes('Purchase')) continue;
      const price = a.OrderManagementData?.Price;
      if (price && typeof price.ListPrice === 'number') {
        return { list: price.ListPrice, msrp: price.MSRP, currency: price.CurrencyCode || 'BRL' };
      }
    }
  }
  return null;
}

function extractInGamePass(p) {
  const now = Date.now();
  for (const sku of p.DisplaySkuAvailabilities || []) {
    if (String(sku.Sku?.SkuType || '').toLowerCase() === 'trial') continue;
    for (const a of sku.Availabilities || []) {
      if (!a.Actions?.includes('License')) continue;
      const start = a.Conditions?.StartDate ? new Date(a.Conditions.StartDate).getTime() : 0;
      const end = a.Conditions?.EndDate ? new Date(a.Conditions.EndDate).getTime() : Infinity;
      if (start > now || now > end) continue;

      // SatisfyingEntitlementKeys é um OR entre cláusulas, onde cada EntitlementKeys é um AND.
      // Ignora cláusulas compostas (ex: Games with Gold / FullWithSubscription + CFQ7TTC0K5DJ:000K).
      const clauses = a.LicensingData?.SatisfyingEntitlementKeys || [];
      const hasStandaloneGamePass = clauses.some((item) => {
        const keys = item?.EntitlementKeys || [];
        return keys.length > 0 && keys.every((k) => GAME_PASS_PRODUCT_RE.test(k));
      });
      if (hasStandaloneGamePass) return true;
    }
  }
  return false;
}

function extractPlatforms(p) {
  const gens = p.Properties?.XboxConsoleGenCompatible;
  const set = new Set();
  if (Array.isArray(gens) && gens.length) {
    if (gens.includes('ConsoleGen9')) set.add('Xbox Series X|S');
    if (gens.includes('ConsoleGen8')) set.add('Xbox One');
  }
  for (const sku of p.DisplaySkuAvailabilities || []) {
    for (const a of sku.Availabilities || []) {
      for (const pl of a.Conditions?.ClientConditions?.AllowedPlatforms || []) {
        if (pl.PlatformName === 'Windows.Desktop') set.add('PC');
        if (pl.PlatformName === 'Windows.Xbox' && !set.has('Xbox Series X|S') && !set.has('Xbox One')) {
          set.add('Xbox');
        }
      }
    }
  }
  return [...set];
}

function mapCatalogProduct(p) {
  const loc = p.LocalizedProperties?.[0] || {};
  const images = loc.Images || [];
  const market = p.MarketProperties?.[0] || {};
  const cover = pickImage(images, ['Poster', 'BoxArt', 'FeaturePromotionalSquareArt']);
  const hero = pickImage(images, ['SuperHeroArt', 'TitledHeroArt', 'BrandedKeyArt', 'Screenshot']);
  const { date, tba } = extractReleaseDate(p);
  const bundleIds = (market.RelatedProducts || [])
    .filter((r) => r.RelationshipType === 'Bundle' && r.RelatedProductId)
    .map((r) => r.RelatedProductId.toUpperCase())
    .slice(0, 6);

  return {
    id: p.ProductId,
    title: loc.ProductTitle || 'Jogo Xbox',
    publisher: loc.PublisherName?.trim() || loc.DeveloperName?.trim() || 'Xbox Store Brasil',
    category: CATEGORY_PT[p.Properties?.Category] || p.Properties?.Category || null,
    releaseDate: date,
    releaseTba: tba,
    cover: cover ? imageUrl(cover.Uri, { w: 500, q: 88 }) : null,
    hero: hero ? imageUrl(hero.Uri, { w: 640, q: 60 }) : null,
    price: extractPrice(p),
    inGamePass: extractInGamePass(p),
    platforms: extractPlatforms(p),
    bundleIds,
    slug: slugify(loc.ProductTitle || ''),
  };
}

async function fetchJsonTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImageDataUri(url, timeoutMs = 4500) {
  if (!url) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || 'image/jpeg';
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${ct.split(';')[0]};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function raceWithTimeout(promise, ms) {
  return Promise.race([
    promise.catch(() => null),
    new Promise((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

export async function fetchOgGameBundle(rawId, { includePriceHistory = false } = {}) {
  const id = String(rawId || '').trim().toUpperCase();
  if (!BIGID_RE.test(id)) return null;

  const cacheKey = `${id}:${includePriceHistory ? 'full' : 'fast'}`;
  const cached = metaCache.get(cacheKey);
  if (cached && Date.now() - cached.at < PNG_CACHE_TTL_MS) {
    return cached.data;
  }

  const data = await fetchJsonTimeout(
    `${CATALOG}/products?bigIds=${encodeURIComponent(id)}&market=${MARKET}&languages=${LANG}`,
    4500
  );
  const product = data?.Products?.[0];
  if (!product) return null;

  const game = mapCatalogProduct(product);

  // Resolve data/preço de bundles se necessário + busca status Game Pass em paralelo
  const bundlePromise =
    (game.releaseTba || !game.price) && game.bundleIds.length > 0
      ? fetchJsonTimeout(
          `${CATALOG}/products?bigIds=${encodeURIComponent(game.bundleIds.join(','))}&market=${MARKET}&languages=${LANG}`,
          3500
        )
      : Promise.resolve(null);

  const gpPromise = fetchGamePassStatus([game.id, ...game.bundleIds]).catch(() => null);
  const priceHistoryPromise = includePriceHistory
    ? raceWithTimeout(fetchPriceHistoryFromDeku({ slug: game.slug, query: game.title }), 2200)
    : Promise.resolve(null);

  const [bundleData, gpStatus, priceHistory] = await Promise.all([
    bundlePromise,
    gpPromise,
    priceHistoryPromise,
  ]);

  if (bundleData?.Products?.length) {
    const bundles = bundleData.Products.map(mapCatalogProduct);
    if (game.releaseTba || !game.releaseDate) {
      const validDates = bundles
        .filter((b) => b.releaseDate && !b.releaseTba)
        .map((b) => b.releaseDate)
        .sort((a, b) => a.getTime() - b.getTime());
      if (validDates.length) {
        game.releaseDate = validDates[0];
        game.releaseTba = false;
      }
    }
    if (!game.price) {
      const priced = bundles
        .filter((b) => b.price && !/\bupgrade\b/i.test(b.title))
        .sort((a, b) => a.price.list - b.price.list)[0];
      if (priced) game.price = priced.price;
    }
    if (!game.inGamePass && bundles.some((b) => b.inGamePass)) {
      game.inGamePass = true;
    }
  }

  const result = { game, gpStatus, priceHistory };
  if (metaCache.size > 200) {
    const oldest = metaCache.keys().next().value;
    if (oldest) metaCache.delete(oldest);
  }
  metaCache.set(cacheKey, { data: result, at: Date.now() });
  return result;
}

function xboxLogoSvg(size = 34) {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg',
    },
    h('circle', { cx: '12', cy: '12', r: '12', fill: '#107C10' }),
    h('path', {
      fill: '#ffffff',
      d: 'M12 6.2s-1.9-1.1-3.4-1.2c-.6 0-1 .2-1 .2A8 8 0 0 1 12 4a8 8 0 0 1 4.4 1.2s-.4-.2-1-.2c-1.5.1-3.4 1.2-3.4 1.2zm3 2.2c1.7 2 4.4 6 3.6 7.7A8 8 0 0 0 20 12a8 8 0 0 0-2.4-5.7c-.4 0-1.2.4-2.6 2.1zM9 8.4C7.6 6.7 6.8 6.3 6.4 6.3A8 8 0 0 0 4 12c0 1.6.5 3 1.4 4.1C4.6 14.4 7.3 10.4 9 8.4zm3 2.1c-2.3 1.8-6.4 6.3-5.2 7.6A8 8 0 0 0 12 20a8 8 0 0 0 5.2-1.9c1.2-1.3-2.9-5.8-5.2-7.6z',
    })
  );
}

function trophySvg(size = 16, color = '#fcd34d') {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: color,
      strokeWidth: '2.1',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      xmlns: 'http://www.w3.org/2000/svg',
    },
    h('path', { d: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6' }),
    h('path', { d: 'M18 9h1.5a2.5 2.5 0 0 0 0-5H18' }),
    h('path', { d: 'M4 22h16' }),
    h('path', { d: 'M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22' }),
    h('path', { d: 'M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22' }),
    h('path', { d: 'M18 2H6v7a6 6 0 0 0 12 0V2Z' })
  );
}

function playTriangleSvg(size = 14, color = '#ffffff') {
  return h(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: color,
      xmlns: 'http://www.w3.org/2000/svg',
    },
    h('polygon', { points: '7,4 20,12 7,20' })
  );
}

function formatPriceText(price) {
  if (!price || typeof price.list !== 'number') return null;
  if (price.list === 0) return 'Gratuito';
  return brlFmt.format(price.list);
}

function buildGameCardData({ game, gpStatus, priceHistory }) {
  const now = Date.now();
  const isReleased = Boolean(!game.releaseTba && game.releaseDate && game.releaseDate.getTime() <= now);
  const gpDate = gpStatus?.date ? new Date(gpStatus.date) : null;
  const gpStatusType = gpStatus?.status || null;
  const isLeaving = gpStatusType === 'leaving' && gpDate && gpDate.getTime() > now;
  const isComing = gpStatusType === 'coming';
  const isDayOne =
    isComing &&
    !isReleased &&
    Boolean(
      game.releaseTba ||
        !game.releaseDate ||
        !gpDate ||
        Math.abs(gpDate.getTime() - game.releaseDate.getTime()) <= 36 * 60 * 60 * 1000
    );

  const pills = [];
  if (game.category) pills.push(game.category);
  for (const pl of (game.platforms || []).slice(0, 2)) pills.push(pl);

  const priceText = formatPriceText(game.price);
  const hasDiscount = Boolean(
    game.price && game.price.msrp > game.price.list && game.price.list > 0
  );
  const discountPct = hasDiscount
    ? Math.round((1 - game.price.list / game.price.msrp) * 100)
    : null;
  const lowestText =
    priceHistory?.lowestPrice != null ? `Menor histórico: ${brlFmt.format(priceHistory.lowestPrice)}` : null;

  let tone = 'green';
  let primaryLabel = 'Lançamento';
  let primaryBadge = null;
  let primaryValue = 'A anunciar';
  let primarySub = 'Data ainda não divulgada na loja';

  if (isLeaving) {
    tone = 'red';
    primaryLabel = 'Saindo do Game Pass';
    primaryValue = shortDateBr.format(gpDate);
    primarySub = `Deixa o catálogo às ${timeBr.format(gpDate)} (Brasília)`;
  } else if (isComing && isReleased) {
    primaryLabel = 'Chegando ao Game Pass';
    primaryValue = gpDate ? shortDateBr.format(gpDate) : 'Em breve';
    primarySub = gpDate
      ? `Entra no catálogo às ${timeBr.format(gpDate)} (Brasília)`
      : 'Confirmado para o catálogo';
  } else if (!isReleased) {
    primaryLabel = 'Lançamento';
    if (isDayOne || game.inGamePass) primaryBadge = 'Day One';
    const effectiveDate = !game.releaseTba && game.releaseDate ? game.releaseDate : gpDate;
    primaryValue = effectiveDate ? shortDateBr.format(effectiveDate) : 'A anunciar';
    primarySub =
      isDayOne || game.inGamePass
        ? 'Incluso no Game Pass no lançamento'
        : effectiveDate
          ? 'Confira contagem & Truque Nova Zelândia'
          : 'Acompanhe no Quando lança?';
  } else {
    primaryLabel = 'Já disponível';
    if (game.inGamePass) primaryBadge = 'Game Pass';
    primaryValue = game.releaseDate ? shortDateBr.format(game.releaseDate) : 'Na loja Xbox';
    primarySub = game.inGamePass
      ? 'Incluso no catálogo Xbox Game Pass'
      : 'Disponível na Microsoft Store Brasil';
  }

  let secondaryLabel = 'Preço atual';
  let secondaryBadge = discountPct ? `-${discountPct}%` : null;
  let secondaryValue = priceText || 'Loja Xbox';
  let secondarySub =
    lowestText ||
    (hasDiscount && game.price?.msrp
      ? `De ${brlFmt.format(game.price.msrp)} na Xbox Store`
      : 'Xbox Store Brasil');

  if (!priceText && !isReleased && !game.releaseTba && game.releaseDate) {
    secondaryLabel = 'Horário Brasil';
    secondaryBadge = null;
    secondaryValue = dayMonthTimeBr.format(game.releaseDate).replace(', ', ' · ');
    secondarySub = 'Confira contagem & Truque NZ';
  } else if (!priceText && (isDayOne || game.inGamePass)) {
    secondaryLabel = 'Game Pass';
    secondaryBadge = null;
    secondaryValue = 'Day One';
    secondarySub = 'Incluso na assinatura';
  }

  return {
    tone,
    title: game.title,
    publisher: game.publisher,
    pills: pills.slice(0, 3),
    primaryLabel,
    primaryBadge,
    primaryValue,
    primarySub,
    secondaryLabel,
    secondaryBadge,
    secondaryValue,
    secondarySub,
  };
}

function buildGameOgElement(card, { coverUri, heroUri }) {
  const isLeaving = card.tone === 'red';
  const glowColor = isLeaving ? 'rgba(239, 68, 68, 0.24)' : 'rgba(16, 124, 16, 0.30)';
  const accentHex = isLeaving ? '#fb7185' : '#4ade80';
  const cardBg = isLeaving
    ? 'linear-gradient(135deg, rgba(239,68,68,0.24) 0%, rgba(244,63,94,0.09) 55%, rgba(255,255,255,0.02) 100%)'
    : 'linear-gradient(135deg, rgba(16,124,16,0.32) 0%, rgba(16,124,16,0.12) 55%, rgba(255,255,255,0.02) 100%)';
  const cardBorder = isLeaving ? 'rgba(251, 113, 133, 0.34)' : 'rgba(74, 222, 128, 0.34)';

  const titleFontSize = card.title.length > 36 ? 42 : card.title.length > 24 ? 48 : 56;
  const displayTitle = card.title.length > 56 ? `${card.title.slice(0, 53).trim()}...` : card.title;

  return h(
    'div',
    {
      style: {
        position: 'relative',
        width: '1200px',
        height: '630px',
        display: 'flex',
        overflow: 'hidden',
        backgroundColor: '#080a09',
        fontFamily: 'Plus Jakarta Sans',
        color: '#f5f5f5',
      },
    },
    // Background hero dimmed
    heroUri &&
      h('img', {
        src: heroUri,
        width: 1200,
        height: 630,
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1200px',
          height: '630px',
          objectFit: 'cover',
          opacity: 0.2,
        },
      }),
    // Dark horizontal overlay
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '1200px',
        height: '630px',
        display: 'flex',
        backgroundImage:
          'linear-gradient(95deg, rgba(8,10,9,0.97) 0%, rgba(8,10,9,0.84) 48%, rgba(8,10,9,0.92) 100%)',
      },
    }),
    // Dark vertical overlay
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '1200px',
        height: '630px',
        display: 'flex',
        backgroundImage:
          'linear-gradient(180deg, rgba(8,10,9,0.45) 0%, rgba(8,10,9,0.18) 45%, rgba(8,10,9,0.95) 100%)',
      },
    }),
    // Atmospheric glow top-left
    h('div', {
      style: {
        position: 'absolute',
        left: '-120px',
        top: '-120px',
        width: '560px',
        height: '560px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage: `radial-gradient(circle, ${glowColor} 0%, rgba(8,10,9,0) 70%)`,
      },
    }),
    // Atmospheric glow bottom-right
    h('div', {
      style: {
        position: 'absolute',
        right: '-90px',
        bottom: '-150px',
        width: '500px',
        height: '500px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage: `radial-gradient(circle, ${glowColor} 0%, rgba(8,10,9,0) 72%)`,
      },
    }),
    // Subtle outer border frame
    h('div', {
      style: {
        position: 'absolute',
        top: '18px',
        left: '18px',
        width: '1164px',
        height: '594px',
        borderRadius: '28px',
        border: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
      },
    }),
    // Main layout
    h(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          width: '100%',
          height: '100%',
          padding: '48px 54px',
          alignItems: 'center',
        },
      },
      // Left: Game Cover
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexShrink: 0,
            width: '320px',
            height: '480px',
            borderRadius: '24px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.16)',
            boxShadow: `0 28px 60px -12px rgba(0,0,0,0.85), 0 0 36px ${glowColor}`,
            backgroundColor: '#111513',
            alignItems: 'center',
            justifyContent: 'center',
          },
        },
        coverUri
          ? h('img', {
              src: coverUri,
              width: 320,
              height: 480,
              style: { width: '320px', height: '480px', objectFit: 'cover' },
            })
          : xboxLogoSvg(88)
      ),
      // Right: Brand + Title + 2 Highlight Cards
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            height: '480px',
            marginLeft: '48px',
            justifyContent: 'space-between',
          },
        },
        // Top Brand Bar (sem o selo XBOX BR, conforme solicitado)
        h(
          'div',
          {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            },
          },
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center' } },
            xboxLogoSvg(34),
            h(
              'span',
              {
                style: {
                  marginLeft: '12px',
                  fontFamily: 'Outfit',
                  fontSize: '24px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                },
              },
              'Quando lança?'
            )
          ),
          h(
            'span',
            {
              style: {
                fontFamily: 'JetBrains Mono',
                fontSize: '14px',
                fontWeight: 500,
                color: 'rgba(255,255,255,0.45)',
              },
            },
            'xbox.paganini.dev'
          )
        ),
        // Middle: Pills + Title + Publisher
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column' } },
          card.pills.length > 0 &&
            h(
              'div',
              { style: { display: 'flex', flexWrap: 'wrap', marginBottom: '14px' } },
              ...card.pills.map((pill, idx) =>
                h(
                  'span',
                  {
                    style: {
                      display: 'flex',
                      alignItems: 'center',
                      padding: '6px 14px',
                      marginRight: idx < card.pills.length - 1 ? '8px' : '0px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      fontSize: '13px',
                      fontWeight: 600,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: 'rgba(255,255,255,0.78)',
                    },
                  },
                  pill
                )
              )
            ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                fontFamily: 'Outfit',
                fontSize: `${titleFontSize}px`,
                fontWeight: 800,
                lineHeight: 1.08,
                letterSpacing: '-0.025em',
                color: '#ffffff',
              },
            },
            displayTitle
          ),
          h(
            'div',
            {
              style: {
                display: 'flex',
                marginTop: '12px',
                fontSize: '21px',
                fontWeight: 500,
                color: 'rgba(255,255,255,0.58)',
              },
            },
            card.publisher
          )
        ),
        // Bottom Row: 2 Cards
        h(
          'div',
          { style: { display: 'flex', width: '100%' } },
          // Card 1: Primary Highlight
          h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 1.25,
                padding: '22px 24px',
                marginRight: '18px',
                borderRadius: '20px',
                backgroundImage: cardBg,
                border: `1px solid ${cardBorder}`,
              },
            },
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                },
              },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center' } },
                h('div', {
                  style: {
                    width: '9px',
                    height: '9px',
                    borderRadius: '999px',
                    backgroundColor: accentHex,
                    marginRight: '8px',
                    display: 'flex',
                  },
                }),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '13px',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: accentHex,
                    },
                  },
                  card.primaryLabel
                )
              ),
              card.primaryBadge &&
                h(
                  'span',
                  {
                    style: {
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(74,222,128,0.18)',
                      border: '1px solid rgba(74,222,128,0.38)',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      color: '#4ade80',
                    },
                  },
                  card.primaryBadge
                )
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '10px',
                  fontFamily: 'Outfit',
                  fontSize: '32px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                },
              },
              card.primaryValue
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '4px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.62)',
                },
              },
              card.primarySub
            )
          ),
          // Card 2: Secondary Highlight
          h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                flex: 0.85,
                padding: '22px 24px',
                borderRadius: '20px',
                backgroundImage:
                  'linear-gradient(145deg, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.02) 100%)',
                border: '1px solid rgba(255,255,255,0.10)',
              },
            },
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                },
              },
              h(
                'span',
                {
                  style: {
                    fontSize: '13px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'rgba(255,255,255,0.5)',
                  },
                },
                card.secondaryLabel
              ),
              card.secondaryBadge &&
                h(
                  'span',
                  {
                    style: {
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'rgba(74,222,128,0.18)',
                      fontSize: '12px',
                      fontWeight: 700,
                      color: '#4ade80',
                    },
                  },
                  card.secondaryBadge
                )
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '10px',
                  fontFamily: 'Outfit',
                  fontSize: '32px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#ffffff',
                },
              },
              card.secondaryValue
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '4px',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.55)',
                },
              },
              card.secondarySub
            )
          )
        )
      )
    )
  );
}

function buildHomeOgElement(coverUris = []) {
  return h(
    'div',
    {
      style: {
        position: 'relative',
        width: '1200px',
        height: '630px',
        display: 'flex',
        overflow: 'hidden',
        backgroundColor: '#080a09',
        backgroundImage:
          'linear-gradient(135deg, #0b140e 0%, #080a09 48%, #0a100c 100%)',
        fontFamily: 'Plus Jakarta Sans',
        color: '#f5f5f5',
      },
    },
    // Gradiente sutil sem linhas/grid no fundo (conforme solicitado)
    h('div', {
      style: {
        position: 'absolute',
        left: '-110px',
        top: '-120px',
        width: '640px',
        height: '640px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage: 'radial-gradient(circle, rgba(16,124,16,0.32) 0%, rgba(8,10,9,0) 70%)',
      },
    }),
    h('div', {
      style: {
        position: 'absolute',
        right: '40px',
        bottom: '-180px',
        width: '560px',
        height: '560px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage: 'radial-gradient(circle, rgba(74,222,128,0.13) 0%, rgba(8,10,9,0) 70%)',
      },
    }),
    h('div', {
      style: {
        position: 'absolute',
        top: '18px',
        left: '18px',
        width: '1164px',
        height: '594px',
        borderRadius: '28px',
        border: '1px solid rgba(255,255,255,0.08)',
        display: 'flex',
      },
    }),
    // Content
    h(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          width: '100%',
          height: '100%',
          padding: '56px 64px',
          alignItems: 'center',
          justifyContent: 'space-between',
        },
      },
      // Left: Brand + Pitch (sem o badge PORTAL XBOX BRASIL)
      h(
        'div',
        {
          style: {
            display: 'flex',
            flexDirection: 'column',
            width: '620px',
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', marginBottom: '22px' } },
          xboxLogoSvg(46)
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              fontFamily: 'Outfit',
              fontSize: '68px',
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
              color: '#ffffff',
            },
          },
          'Quando lança?'
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              marginTop: '20px',
              fontSize: '22px',
              lineHeight: 1.45,
              color: 'rgba(255,255,255,0.68)',
              maxWidth: '560px',
            },
          },
          'Contagem regressiva de lançamentos, Truque da Nova Zelândia, radar do Game Pass, histórico de preços e pontos Microsoft Rewards.'
        ),
        h(
          'div',
          { style: { display: 'flex', flexWrap: 'wrap', marginTop: '28px' } },
          h(
            'span',
            {
              style: {
                padding: '10px 18px',
                marginRight: '10px',
                borderRadius: '14px',
                backgroundColor: 'rgba(16,124,16,0.22)',
                border: '1px solid rgba(74,222,128,0.3)',
                fontSize: '15px',
                fontWeight: 600,
                color: '#86efac',
              },
            },
            'Truque Nova Zelândia'
          ),
          h(
            'span',
            {
              style: {
                padding: '10px 18px',
                marginRight: '10px',
                borderRadius: '14px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.11)',
                fontSize: '15px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.85)',
              },
            },
            'Game Pass BR'
          ),
          h(
            'span',
            {
              style: {
                padding: '10px 18px',
                borderRadius: '14px',
                backgroundColor: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.11)',
                fontSize: '15px',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.85)',
              },
            },
            'Histórico de Preços'
          )
        ),
        h(
          'div',
          {
            style: {
              display: 'flex',
              marginTop: '28px',
              fontFamily: 'JetBrains Mono',
              fontSize: '16px',
              fontWeight: 500,
              color: 'rgba(255,255,255,0.45)',
            },
          },
          'xbox.paganini.dev'
        )
      ),
      // Right: 3 fanned covers showcase
      h(
        'div',
        {
          style: {
            position: 'relative',
            display: 'flex',
            width: '400px',
            height: '460px',
            flexShrink: 0,
          },
        },
        coverUris[1] &&
          h(
            'div',
            {
              style: {
                position: 'absolute',
                left: '0px',
                top: '44px',
                width: '210px',
                height: '315px',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.14)',
                transform: 'rotate(-7deg)',
                boxShadow: '0 24px 48px rgba(0,0,0,0.75)',
                opacity: 0.85,
                display: 'flex',
              },
            },
            h('img', {
              src: coverUris[1],
              width: 210,
              height: 315,
              style: { width: '210px', height: '315px', objectFit: 'cover' },
            })
          ),
        coverUris[2] &&
          h(
            'div',
            {
              style: {
                position: 'absolute',
                right: '0px',
                top: '58px',
                width: '210px',
                height: '315px',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.14)',
                transform: 'rotate(7deg)',
                boxShadow: '0 24px 48px rgba(0,0,0,0.75)',
                opacity: 0.85,
                display: 'flex',
              },
            },
            h('img', {
              src: coverUris[2],
              width: 210,
              height: 315,
              style: { width: '210px', height: '315px', objectFit: 'cover' },
            })
          ),
        coverUris[0] &&
          h(
            'div',
            {
              style: {
                position: 'absolute',
                left: '76px',
                top: '16px',
                width: '248px',
                height: '372px',
                borderRadius: '22px',
                overflow: 'hidden',
                border: '1px solid rgba(74,222,128,0.35)',
                boxShadow: '0 30px 64px rgba(0,0,0,0.9), 0 0 40px rgba(16,124,16,0.35)',
                display: 'flex',
              },
            },
            h('img', {
              src: coverUris[0],
              width: 248,
              height: 372,
              style: { width: '248px', height: '372px', objectFit: 'cover' },
            })
          )
      )
    )
  );
}

async function fetchHomeShowcaseCovers() {
  const fallbackIds = ['9PMN4DGRT1LN', '9N3F1LW9HC6C', '9MVJTC8JZ348'];
  let ids = fallbackIds;
  try {
    const feed = await raceWithTimeout(fetchPortalFeed(), 2500);
    const picked = [
      ...(feed?.comingSoonGp || []).slice(0, 2),
      ...(feed?.trending || []).slice(0, 2),
      ...(feed?.leavingSoonGp || []).slice(0, 2),
    ];
    const unique = [...new Set(picked)].slice(0, 6);
    if (unique.length >= 3) ids = unique;
  } catch {
    // usa fallback
  }

  const data = await fetchJsonTimeout(
    `${CATALOG}/products?bigIds=${encodeURIComponent(ids.join(','))}&market=${MARKET}&languages=${LANG}`,
    4000
  );
  const coverUrls = (data?.Products || [])
    .map((p) => {
      const imgs = p.LocalizedProperties?.[0]?.Images || [];
      const c = pickImage(imgs, ['Poster', 'BoxArt']);
      return c ? imageUrl(c.Uri, { w: 400, q: 85 }) : null;
    })
    .filter(Boolean)
    .slice(0, 3);

  const uris = await Promise.all(coverUrls.map((u) => fetchImageDataUri(u, 3500)));
  return uris.filter(Boolean);
}

async function renderElementToPng(element) {
  const svg = await satori(element, {
    width: 1200,
    height: 630,
    fonts: loadFonts(),
  });
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: 1200 },
  });
  return resvg.render().asPng();
}

function resolveOgTarget(rawInput) {
  if (rawInput && typeof rawInput === 'object') {
    const page = String(rawInput.page || '').trim();
    const id = String(rawInput.id || '').trim();
    if (RECAP_TGA_2026_RE.test(page) || RECAP_TGA_2026_RE.test(id)) {
      return { kind: 'recap-tga-2026', id: '' };
    }
    const upperId = id.toUpperCase();
    if (BIGID_RE.test(upperId)) {
      return { kind: 'game', id: upperId };
    }
    return { kind: 'home', id: '' };
  }

  const raw = String(rawInput || '').trim();
  if (RECAP_TGA_2026_RE.test(raw)) {
    return { kind: 'recap-tga-2026', id: '' };
  }
  const upperId = raw.toUpperCase();
  if (BIGID_RE.test(upperId)) {
    return { kind: 'game', id: upperId };
  }
  return { kind: 'home', id: '' };
}

async function fetchYoutubeThumbDataUri(videoId, timeoutMs = 3200) {
  if (!videoId) return null;
  const maxRes = await fetchImageDataUri(
    `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
    timeoutMs
  );
  if (maxRes) return maxRes;
  return fetchImageDataUri(`https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`, timeoutMs);
}

async function fetchRecapTga2026Assets() {
  const featuredTrailers = [
    { order: 1, shortTitle: 'BioShock: Memento Mori', videoId: 'MY6Kkd5XR3Q' },
    { order: 3, shortTitle: 'The Witcher 4', videoId: 'ep9S983_0yk' },
  ];

  const [catalogData, ...trailerUris] = await Promise.all([
    fetchJsonTimeout(
      `${CATALOG}/products?bigIds=${RECAP_TGA_2026_GOTY_ID}&market=${MARKET}&languages=${LANG}`,
      3500
    ),
    ...featuredTrailers.map((item) => fetchYoutubeThumbDataUri(item.videoId, 3200)),
  ]);

  let gtaCoverUri = null;
  let gtaHeroUri = null;
  const product = catalogData?.Products?.[0];
  if (product) {
    const imgs = product.LocalizedProperties?.[0]?.Images || [];
    const cover = pickImage(imgs, ['Poster', 'BoxArt', 'FeaturePromotionalSquareArt']);
    const hero = pickImage(imgs, ['SuperHeroArt', 'TitledHeroArt', 'BrandedKeyArt', 'Screenshot']);
    [gtaCoverUri, gtaHeroUri] = await Promise.all([
      cover ? fetchImageDataUri(imageUrl(cover.Uri, { w: 420, q: 88 }), 3200) : null,
      hero ? fetchImageDataUri(imageUrl(hero.Uri, { w: 640, q: 60 }), 2800) : null,
    ]);
  }

  const trailers = featuredTrailers.map((item, idx) => ({
    ...item,
    thumbUri: trailerUris[idx] || null,
  }));

  return { gtaCoverUri, gtaHeroUri, trailers };
}

function buildRecapTga2026OgElement({ gtaCoverUri, gtaHeroUri, trailers = [] } = {}) {
  const goty = TGA_WINNER_CATEGORIES[0] || {
    winner: { name: 'Grand Theft Auto VI', studio: 'Rockstar Games' },
  };
  const topWinners = (RECAP_META.topWinners || []).slice(0, 3);
  const totalAnnouncements = TGA_ANNOUNCEMENTS.length;
  const totalCategories = TGA_WINNER_CATEGORIES.length;
  const remainingAnnouncements = Math.max(0, totalAnnouncements - trailers.length);

  return h(
    'div',
    {
      style: {
        position: 'relative',
        width: '1200px',
        height: '630px',
        display: 'flex',
        overflow: 'hidden',
        backgroundColor: '#080a09',
        backgroundImage:
          'linear-gradient(135deg, #161007 0%, #080a09 48%, #09120c 100%)',
        fontFamily: 'Plus Jakarta Sans',
        color: '#f5f5f5',
      },
    },
    // Subtle background hero art dimmed
    gtaHeroUri &&
      h('img', {
        src: gtaHeroUri,
        width: 1200,
        height: 630,
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '1200px',
          height: '630px',
          objectFit: 'cover',
          opacity: 0.14,
        },
      }),
    // Dark horizontal overlay
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '1200px',
        height: '630px',
        display: 'flex',
        backgroundImage:
          'linear-gradient(100deg, rgba(8,10,9,0.96) 0%, rgba(8,10,9,0.85) 52%, rgba(8,10,9,0.93) 100%)',
      },
    }),
    // Dark vertical overlay
    h('div', {
      style: {
        position: 'absolute',
        top: 0,
        left: 0,
        width: '1200px',
        height: '630px',
        display: 'flex',
        backgroundImage:
          'linear-gradient(180deg, rgba(8,10,9,0.42) 0%, rgba(8,10,9,0.16) 45%, rgba(8,10,9,0.94) 100%)',
      },
    }),
    // Golden atmospheric glow top-left
    h('div', {
      style: {
        position: 'absolute',
        left: '-110px',
        top: '-130px',
        width: '620px',
        height: '620px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage:
          'radial-gradient(circle, rgba(245, 158, 11, 0.24) 0%, rgba(8, 10, 9, 0) 70%)',
      },
    }),
    // Golden atmospheric glow top-right
    h('div', {
      style: {
        position: 'absolute',
        right: '-60px',
        top: '-110px',
        width: '500px',
        height: '500px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage:
          'radial-gradient(circle, rgba(251, 191, 36, 0.17) 0%, rgba(8, 10, 9, 0) 70%)',
      },
    }),
    // Xbox green atmospheric glow bottom-right
    h('div', {
      style: {
        position: 'absolute',
        right: '140px',
        bottom: '-180px',
        width: '560px',
        height: '560px',
        borderRadius: '999px',
        display: 'flex',
        backgroundImage:
          'radial-gradient(circle, rgba(16, 124, 16, 0.24) 0%, rgba(8, 10, 9, 0) 72%)',
      },
    }),
    // Subtle outer border frame with warm golden rim
    h('div', {
      style: {
        position: 'absolute',
        top: '18px',
        left: '18px',
        width: '1164px',
        height: '594px',
        borderRadius: '28px',
        border: '1px solid rgba(251, 191, 36, 0.18)',
        display: 'flex',
      },
    }),
    // Main content container (usa width/height 100% para padding border-box no Satori)
    h(
      'div',
      {
        style: {
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          padding: '42px 52px',
        },
      },
      // Row 1: Top Brand Bar
      h(
        'div',
        {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            height: '36px',
            flexShrink: 0,
          },
        },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center' } },
          xboxLogoSvg(34),
          h(
            'span',
            {
              style: {
                marginLeft: '12px',
                fontFamily: 'Outfit',
                fontSize: '24px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#ffffff',
              },
            },
            'Quando lança?'
          )
        ),
        h(
          'span',
          {
            style: {
              fontFamily: 'JetBrains Mono',
              fontSize: '14px',
              fontWeight: 500,
              color: 'rgba(255,255,255,0.52)',
            },
          },
          'xbox.paganini.dev/recapTGA2026'
        )
      ),
      // Row 2: Two Columns (altura exata de 486px -> 42 + 36 + 24 + 486 + 42 = 630px)
      h(
        'div',
        {
          style: {
            display: 'flex',
            marginTop: '24px',
            height: '486px',
            width: '100%',
            alignItems: 'stretch',
            justifyContent: 'space-between',
          },
        },
        // Left Column: Editorial Headline + Lead + 2 Liquid Glass Cards
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: '626px',
              height: '486px',
            },
          },
          h(
            'div',
            { style: { display: 'flex', flexDirection: 'column', paddingTop: '8px' } },
            // Eyebrow badges
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', marginBottom: '20px' } },
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    padding: '6px 14px',
                    marginRight: '10px',
                    borderRadius: '999px',
                    backgroundImage:
                      'linear-gradient(90deg, rgba(245,158,11,0.24) 0%, rgba(251,191,36,0.14) 100%)',
                    border: '1px solid rgba(251,191,36,0.42)',
                  },
                },
                trophySvg(14, '#fcd34d'),
                h(
                  'span',
                  {
                    style: {
                      marginLeft: '7px',
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                      color: '#fde68a',
                    },
                  },
                  'Recap · Especial TGA 2026'
                )
              ),
              h(
                'span',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    padding: '6px 13px',
                    borderRadius: '999px',
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontFamily: 'JetBrains Mono',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: 'rgba(255,255,255,0.68)',
                  },
                },
                '11 DEZ 2026'
              )
            ),
            // Main Title
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  fontFamily: 'Outfit',
                  fontSize: '56px',
                  fontWeight: 800,
                  lineHeight: 1.04,
                  letterSpacing: '-0.03em',
                  color: '#ffffff',
                },
              },
              'The Game Awards 2026'
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '10px',
                  fontFamily: 'Outfit',
                  fontSize: '36px',
                  fontWeight: 700,
                  lineHeight: 1.12,
                  letterSpacing: '-0.02em',
                  color: '#fcd34d',
                },
              },
              'Anúncios, trailers e vencedores'
            ),
            // Subtitle
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '20px',
                  fontSize: '20px',
                  fontWeight: 500,
                  lineHeight: 1.46,
                  color: 'rgba(255,255,255,0.68)',
                  maxWidth: '588px',
                },
              },
              `Cobertura completa em português com todos os ${totalAnnouncements} anúncios na ordem do palco e as ${totalCategories} categorias premiadas.`
            )
          ),
          // Bottom 2 Highlight Cards (sem height fixo para respeitar padding natural no Satori)
          h(
            'div',
            { style: { display: 'flex', width: '100%' } },
            // Card 1: GOTY Highlight (Gold Liquid Glass)
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1.32,
                  padding: '20px 22px',
                  marginRight: '16px',
                  borderRadius: '20px',
                  backgroundImage:
                    'linear-gradient(135deg, rgba(245,158,11,0.24) 0%, rgba(251,191,36,0.09) 55%, rgba(255,255,255,0.02) 100%)',
                  border: '1px solid rgba(251,191,36,0.38)',
                },
              },
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%',
                  },
                },
                h(
                  'div',
                  { style: { display: 'flex', alignItems: 'center' } },
                  trophySvg(14, '#fbbf24'),
                  h(
                    'span',
                    {
                      style: {
                        marginLeft: '7px',
                        fontSize: '12px',
                        fontWeight: 700,
                        letterSpacing: '0.11em',
                        textTransform: 'uppercase',
                        color: '#fbbf24',
                      },
                    },
                    'Jogo do Ano (GOTY)'
                  )
                ),
                h(
                  'span',
                  {
                    style: {
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(251,191,36,0.2)',
                      border: '1px solid rgba(253,224,71,0.38)',
                      fontFamily: 'JetBrains Mono',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#fef08a',
                    },
                  },
                  `${topWinners[0]?.count || 8} PRÊMIOS`
                )
              ),
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    marginTop: '12px',
                    fontFamily: 'Outfit',
                    fontSize: '28px',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    color: '#ffffff',
                  },
                },
                goty.winner.name
              ),
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    marginTop: '4px',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'rgba(255,255,255,0.64)',
                  },
                },
                `${goty.winner.studio || 'Rockstar Games'} · Maior vencedor da noite`
              )
            ),
            // Card 2: Coverage Stats (Emerald/Dark Liquid Glass)
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 0.84,
                  padding: '20px 22px',
                  borderRadius: '20px',
                  backgroundImage:
                    'linear-gradient(135deg, rgba(16,124,16,0.28) 0%, rgba(16,124,16,0.10) 55%, rgba(255,255,255,0.02) 100%)',
                  border: '1px solid rgba(74,222,128,0.34)',
                },
              },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center' } },
                h('div', {
                  style: {
                    width: '8px',
                    height: '8px',
                    borderRadius: '999px',
                    backgroundColor: '#4ade80',
                    marginRight: '8px',
                    display: 'flex',
                  },
                }),
                h(
                  'span',
                  {
                    style: {
                      fontSize: '12px',
                      fontWeight: 700,
                      letterSpacing: '0.11em',
                      textTransform: 'uppercase',
                      color: '#4ade80',
                    },
                  },
                  'No Palco'
                )
              ),
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    marginTop: '12px',
                    fontFamily: 'Outfit',
                    fontSize: '28px',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    color: '#ffffff',
                  },
                },
                `${totalAnnouncements} anúncios`
              ),
              h(
                'div',
                {
                  style: {
                    display: 'flex',
                    marginTop: '4px',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: 'rgba(255,255,255,0.6)',
                  },
                },
                `Trailers + ${totalCategories} categorias`
              )
            )
          )
        ),
        // Right Column: GOTY Podium Spotlight + Featured Trailers Strip
        h(
          'div',
          {
            style: {
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: '430px',
              height: '486px',
              marginLeft: '40px',
            },
          },
          // Panel 1: GOTY Cover + Top 3 Podium
          h(
            'div',
            {
              style: {
                display: 'flex',
                padding: '16px',
                borderRadius: '22px',
                backgroundImage:
                  'linear-gradient(145deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.02) 100%)',
                border: '1px solid rgba(251,191,36,0.24)',
                boxShadow: '0 22px 48px -16px rgba(0,0,0,0.8)',
              },
            },
            // GTA VI Cover
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexShrink: 0,
                  width: '134px',
                  height: '202px',
                  borderRadius: '14px',
                  overflow: 'hidden',
                  border: '1px solid rgba(251,191,36,0.45)',
                  backgroundColor: '#111513',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 16px 32px rgba(0,0,0,0.75)',
                },
              },
              gtaCoverUri
                ? h('img', {
                    src: gtaCoverUri,
                    width: 134,
                    height: 202,
                    style: { width: '134px', height: '202px', objectFit: 'cover' },
                  })
                : trophySvg(48, '#fbbf24')
            ),
            // Top Winners List
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  flex: 1,
                  height: '202px',
                  marginLeft: '16px',
                },
              },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center' } },
                trophySvg(13, '#fcd34d'),
                h(
                  'span',
                  {
                    style: {
                      marginLeft: '6px',
                      fontSize: '11px',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                      textTransform: 'uppercase',
                      color: '#fcd34d',
                    },
                  },
                  'Maiores Vencedores'
                )
              ),
              h(
                'div',
                { style: { display: 'flex', flexDirection: 'column' } },
                ...topWinners.map((entry, idx) =>
                  h(
                    'div',
                    {
                      style: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 11px',
                        marginTop: idx === 0 ? '0px' : '7px',
                        borderRadius: '12px',
                        backgroundColor:
                          idx === 0 ? 'rgba(245,158,11,0.16)' : 'rgba(255,255,255,0.04)',
                        border:
                          idx === 0
                            ? '1px solid rgba(251,191,36,0.34)'
                            : '1px solid rgba(255,255,255,0.08)',
                      },
                    },
                    h(
                      'div',
                      { style: { display: 'flex', flexDirection: 'column', flex: 1, marginRight: '8px' } },
                      h(
                        'span',
                        {
                          style: {
                            fontFamily: 'Outfit',
                            fontSize: '14px',
                            fontWeight: 700,
                            color: '#ffffff',
                            lineHeight: 1.15,
                          },
                        },
                        entry.title
                      ),
                      h(
                        'span',
                        {
                          style: {
                            fontSize: '11px',
                            fontWeight: 500,
                            color: 'rgba(255,255,255,0.54)',
                            marginTop: '2px',
                          },
                        },
                        idx === 0 ? 'Jogo do Ano (GOTY)' : entry.note
                      )
                    ),
                    h(
                      'span',
                      {
                        style: {
                          padding: '3px 8px',
                          borderRadius: '999px',
                          backgroundColor:
                            idx === 0 ? 'rgba(251,191,36,0.22)' : 'rgba(255,255,255,0.08)',
                          fontFamily: 'JetBrains Mono',
                          fontSize: '12px',
                          fontWeight: 700,
                          color: idx === 0 ? '#fde68a' : 'rgba(255,255,255,0.85)',
                        },
                      },
                      `${entry.count}x`
                    )
                  )
                )
              )
            )
          ),
          // Panel 2: Featured Stage Trailers (2 x 16:9 previews)
          h(
            'div',
            {
              style: {
                display: 'flex',
                flexDirection: 'column',
                padding: '16px',
                borderRadius: '22px',
                backgroundImage:
                  'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.018) 100%)',
                border: '1px solid rgba(255,255,255,0.1)',
                boxShadow: '0 22px 48px -18px rgba(0,0,0,0.8)',
              },
            },
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '12px',
                  width: '100%',
                },
              },
              h(
                'span',
                {
                  style: {
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: '#4ade80',
                  },
                },
                'Destaques do Palco'
              ),
              h(
                'span',
                {
                  style: {
                    fontFamily: 'JetBrains Mono',
                    fontSize: '11px',
                    fontWeight: 500,
                    color: 'rgba(255,255,255,0.48)',
                  },
                },
                `+${remainingAnnouncements} trailers`
              )
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  justifyContent: 'space-between',
                  width: '100%',
                },
              },
              ...trailers.map((tr, idx) =>
                h(
                  'div',
                  {
                    style: {
                      position: 'relative',
                      display: 'flex',
                      width: '192px',
                      height: '132px',
                      marginRight: idx === 0 ? '12px' : '0px',
                      borderRadius: '14px',
                      overflow: 'hidden',
                      border: '1px solid rgba(255,255,255,0.14)',
                      backgroundColor: '#0c100e',
                    },
                  },
                  tr.thumbUri &&
                    h('img', {
                      src: tr.thumbUri,
                      width: 192,
                      height: 132,
                      style: {
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '192px',
                        height: '132px',
                        objectFit: 'cover',
                      },
                    }),
                  h('div', {
                    style: {
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '192px',
                      height: '132px',
                      display: 'flex',
                      backgroundImage:
                        'linear-gradient(180deg, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.18) 46%, rgba(0,0,0,0.82) 78%, rgba(0,0,0,0.96) 100%)',
                    },
                  }),
                  // Discreet Play badge in top-right corner so artwork/logos stay unobstructed
                  h(
                    'div',
                    {
                      style: {
                        position: 'absolute',
                        top: '9px',
                        right: '9px',
                        width: '28px',
                        height: '28px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(0,0,0,0.68)',
                        border: '1px solid rgba(255,255,255,0.34)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      },
                    },
                    playTriangleSvg(11, '#ffffff')
                  ),
                  // Bottom trailer title
                  h(
                    'div',
                    {
                      style: {
                        position: 'absolute',
                        left: '10px',
                        right: '10px',
                        bottom: '9px',
                        display: 'flex',
                        fontSize: '12px',
                        fontWeight: 700,
                        color: '#ffffff',
                        lineHeight: 1.15,
                      },
                    },
                    tr.shortTitle
                  )
                )
              )
            ),
            h(
              'div',
              {
                style: {
                  display: 'flex',
                  marginTop: '12px',
                  fontSize: '12px',
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.56)',
                },
              },
              'BioShock Remake, Dead Rising, Simpsons: Hit & Run e mais'
            )
          )
        )
      )
    )
  );
}

export async function generateOgImagePng(rawInput) {
  const target = resolveOgTarget(rawInput);
  const cacheKey =
    target.kind === 'game'
      ? `game:${target.id}`
      : target.kind === 'recap-tga-2026'
        ? 'recap-tga-2026'
        : 'home';

  const cached = pngCache.get(cacheKey);
  if (cached && Date.now() - cached.at < PNG_CACHE_TTL_MS) {
    return cached.png;
  }

  let png;
  if (target.kind === 'recap-tga-2026') {
    const assets = await fetchRecapTga2026Assets();
    png = await renderElementToPng(buildRecapTga2026OgElement(assets));
  } else if (target.kind === 'game') {
    const bundle = await fetchOgGameBundle(target.id, { includePriceHistory: true });
    if (bundle?.game) {
      const card = buildGameCardData(bundle);
      const [coverUri, heroUri] = await Promise.all([
        fetchImageDataUri(bundle.game.cover, 4000),
        fetchImageDataUri(bundle.game.hero, 3500),
      ]);
      png = await renderElementToPng(buildGameOgElement(card, { coverUri, heroUri }));
    }
  }

  if (!png) {
    const coverUris = await fetchHomeShowcaseCovers();
    png = await renderElementToPng(buildHomeOgElement(coverUris));
  }

  if (pngCache.size > 40) {
    const oldest = pngCache.keys().next().value;
    if (oldest) pngCache.delete(oldest);
  }
  pngCache.set(cacheKey, { png, at: Date.now() });
  return png;
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function generateGameShareHtml(rawInput, origin = 'https://xbox.paganini.dev') {
  const target = resolveOgTarget(rawInput);
  const base = origin.replace(/\/+$/, '');
  const isHttps = base.startsWith('https://');

  let canonicalUrl = `${base}/`;
  let ogType = 'website';
  let publishedTime = null;
  let title = 'Quando Lança?';
  let description =
    'Contagem regressiva de lançamentos Xbox, Truque da Nova Zelândia, Game Pass, histórico de preços e pontos Microsoft Rewards.';
  let ogImage = `${base}/api/og`;
  let ogImageAlt = 'Quando Lança? — Lançamentos Xbox, Game Pass e histórico de preços';

  if (target.kind === 'recap-tga-2026') {
    const gotyName = TGA_WINNER_CATEGORIES[0]?.winner?.name || 'Grand Theft Auto VI';
    const gotyCount = RECAP_META.topWinners?.[0]?.count || 8;
    canonicalUrl = `${base}/recapTGA2026`;
    ogType = 'article';
    publishedTime = `${RECAP_META.publishedAt || '2026-12-11'}T00:00:00-03:00`;
    title = 'The Game Awards 2026: Todos os anúncios, trailers e vencedores · Quando Lança?';
    description = `Recap completo em português do The Game Awards 2026: ${gotyName} venceu o Jogo do Ano (${gotyCount} prêmios). Veja os ${TGA_ANNOUNCEMENTS.length} anúncios e trailers do palco e a lista oficial das ${TGA_WINNER_CATEGORIES.length} categorias premiadas.`;
    ogImage = `${base}/api/og?page=recap-tga-2026`;
    ogImageAlt = `Recap The Game Awards 2026 — ${TGA_ANNOUNCEMENTS.length} anúncios, trailers e ${TGA_WINNER_CATEGORIES.length} categorias premiadas com ${gotyName} eleito Jogo do Ano`;
  } else if (target.kind === 'game') {
    canonicalUrl = `${base}/jogo/${target.id}`;
    const bundle = await fetchOgGameBundle(target.id, { includePriceHistory: false });
    if (bundle?.game) {
      const { game, gpStatus } = bundle;
      const now = Date.now();
      const isReleased = Boolean(!game.releaseTba && game.releaseDate && game.releaseDate.getTime() <= now);
      const gpDate = gpStatus?.date ? new Date(gpStatus.date) : null;
      const priceText = formatPriceText(game.price);

      title = `${game.title} · Quando Lança?`;
      ogImage = `${base}/api/og?id=${encodeURIComponent(game.id)}`;
      ogImageAlt = `${game.title} no Quando Lança?`;

      const parts = [];
      if (gpStatus?.status === 'leaving' && gpDate && gpDate.getTime() > now) {
        parts.push(`Saindo do Game Pass em ${fullDateBr.format(gpDate)}`);
      } else if (gpStatus?.status === 'coming') {
        if (!isReleased) {
          parts.push(
            game.releaseDate && !game.releaseTba
              ? `Lançamento Day One no Game Pass em ${fullDateBr.format(game.releaseDate)}`
              : 'Confirmado Day One no Xbox Game Pass'
          );
        } else if (gpDate) {
          parts.push(`Chegando ao Game Pass em ${fullDateBr.format(gpDate)}`);
        } else {
          parts.push('Chegando em breve ao Xbox Game Pass');
        }
      } else if (!isReleased && game.releaseDate && !game.releaseTba) {
        parts.push(`Lança em ${fullDateBr.format(game.releaseDate)} — veja contagem regressiva e Truque da Nova Zelândia`);
      } else if (isReleased && game.releaseDate) {
        parts.push(`Já disponível desde ${fullDateBr.format(game.releaseDate)}`);
      }

      if (priceText) parts.push(`Preço na loja Xbox: ${priceText}`);
      if (game.inGamePass && gpStatus?.status !== 'leaving') parts.push('Incluso no Game Pass');

      if (parts.length > 0) {
        description = `${parts.join(' · ')}. Confira histórico de preços e pontos Microsoft Rewards.`;
      }
    }
  }

  const extraArticleMeta = publishedTime
    ? `\n  <meta property="article:published_time" content="${escapeHtml(publishedTime)}" />`
    : '';
  const secureImageMeta = isHttps
    ? `\n  <meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />`
    : '';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="theme-color" content="#0a0d0b" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />${extraArticleMeta}
  <meta property="og:site_name" content="Quando Lança?" />
  <meta property="og:locale" content="pt_BR" />
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />${secureImageMeta}
  <meta property="og:image:type" content="image/png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" />
</head>
<body style="background:#080a09;color:#fff;font-family:sans-serif;">
  <p>Redirecionando para <a href="${escapeHtml(canonicalUrl)}">${escapeHtml(title)}</a>…</p>
</body>
</html>`;
}

async function handleOgImageMiddleware(req, res) {
  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (urlObj.searchParams.get('id') || '').trim();
    const page = (urlObj.searchParams.get('page') || '').trim();
    const png = await generateOgImagePng({ id, page });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.end(png);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ success: false, error: err?.message || 'Erro ao gerar imagem OG' }));
  }
}

async function handleOgPageMiddleware(req, res) {
  try {
    const urlObj = new URL(req.url || '', 'http://localhost');
    const id = (urlObj.searchParams.get('id') || '').trim();
    const page = (urlObj.searchParams.get('page') || '').trim();
    const host = req.headers?.host || 'xbox.paganini.dev';
    const proto = req.headers?.['x-forwarded-proto'] || (host.includes('localhost') ? 'http' : 'https');
    const html = await generateGameShareHtml({ id, page }, `${proto}://${host}`);
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(html);
  } catch (err) {
    res.statusCode = 500;
    res.end(err?.message || 'Erro interno');
  }
}

export function ogPlugin() {
  return {
    name: 'xbox-og',
    configureServer(server) {
      server.middlewares.use('/api/og-page', handleOgPageMiddleware);
      server.middlewares.use('/api/og', handleOgImageMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/og-page', handleOgPageMiddleware);
      server.middlewares.use('/api/og', handleOgImageMiddleware);
    },
  };
}
