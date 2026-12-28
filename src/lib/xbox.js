/**
 * Microsoft Store / Xbox Display Catalog (público, sem autenticação, com CORS liberado).
 *  - Autosuggest: /v7.0/productFamilies/autosuggest
 *  - Produto:     /v7.0/products?bigIds=<ID>
 */

const CATALOG = 'https://displaycatalog.mp.microsoft.com/v7.0';
export const MARKET = 'BR';
export const LANG = 'pt-br';

/** Normaliza URIs de imagem ("//store-images..." -> "https://store-images...") e permite redimensionar. */
export function imageUrl(uri, { w, h, q = 90 } = {}) {
  if (!uri) return null;
  let url = uri.startsWith('//') ? `https:${uri}` : uri;
  const params = new URLSearchParams();
  if (w) params.set('w', w);
  if (h) params.set('h', h);
  if (w || h) params.set('q', q);
  const qs = params.toString();
  return qs ? `${url}${url.includes('?') ? '&' : '?'}${qs}` : url;
}

/**
 * Tenta extrair um Product ID (BigId, 12 caracteres) de um texto:
 *  - "9PLKVSWR299F"
 *  - https://www.xbox.com/pt-BR/games/store/forza-motorsport/9PLKVSWR299F
 *  - https://apps.microsoft.com/detail/9PLKVSWR299F?hl=pt-br
 *  - https://www.microsoft.com/pt-br/p/forza/9plkvswr299f
 */
export function extractProductId(input) {
  const text = (input || '').trim();
  if (!text) return null;

  const isId = (s) => /^[A-Z0-9]{12}$/i.test(s) && /\d/.test(s) && /[A-Z]/i.test(s);
  if (isId(text)) return text.toUpperCase();

  const looksLikeUrl = /^(https?:\/\/|www\.)|xbox\.com|microsoft\.com/i.test(text);
  if (!looksLikeUrl) return null;

  const segments = text.split(/[/?&#=]/).filter(Boolean).reverse();
  const found = segments.find(isId);
  return found ? found.toUpperCase() : null;
}

/** Sugestões de jogos para o texto digitado. */
export async function suggestGames(query, signal) {
  const url =
    `${CATALOG}/productFamilies/autosuggest?market=${MARKET}&languages=${LANG}` +
    `&productFamilyNames=Games&topProducts=8&query=${encodeURIComponent(query)}`;

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();

  const seen = new Set();
  const items = [];
  for (const group of data.Results || []) {
    for (const p of group.Products || []) {
      if (!p.ProductId || seen.has(p.ProductId)) continue;
      seen.add(p.ProductId);
      items.push({
        id: p.ProductId,
        title: p.Title,
        icon: imageUrl(p.Icon, { w: 96, h: 96, q: 80 }),
      });
    }
  }
  return items;
}

const FEATURE_LABELS = {
  SinglePlayer: 'Um jogador',
  XblOnlineMultiPlayer: 'Multijogador online',
  XblLocalMultiPlayer: 'Multijogador local',
  XblOnlineCoop: 'Cooperativo online',
  XblLocalCoop: 'Cooperativo local',
  XblCrossPlatformMultiPlayer: 'Multiplataforma',
  XblCrossPlatformCoop: 'Cooperativo multiplataforma',
  XPA: 'Xbox Play Anywhere',
  ConsoleGen9Optimized: 'Otimizado para Xbox Series X|S',
  Capability4k: '4K Ultra HD',
  CapabilityHDR: 'HDR',
  CapabilityVRR: 'VRR',
  RayTracing: 'Ray tracing',
  '60fps': '60 FPS',
  '120fps': '120 FPS',
  SpatialSound: 'Áudio espacial',
  DolbyAtmos: 'Dolby Atmos',
  ConsoleKeyboardMouse: 'Teclado e mouse',
  XboxLiveCloudSaves: 'Salvamento na nuvem',
  XboxCloudGaming: 'Jogos na nuvem',
};

const PLACEHOLDER_YEARS = (y) => y < 1900 || y >= 2099;

function validDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d;
}

/** Data de lançamento: OriginalReleaseDate do mercado, com fallbacks nas SKUs. */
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
    if (!d) continue;
    if (PLACEHOLDER_YEARS(d.getUTCFullYear())) continue;
    return { date: d, tba: false };
  }
  return { date: null, tba: true };
}

const GAME_PASS_PRODUCT_RE = /CFQ7TTC0(KHS0|K6L8|KGQ8|P85B|K5DJ)/i;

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
      // Licenças legadas de Games with Gold / FullWithSubscription combinam um produto + CFQ7TTC0K5DJ:000K
      // na mesma cláusula (ex: [FullWithSubscription, big:CFQ7TTC0K5DJ:000K]) e NÃO significam catálogo ativo.
      // Só considera no Game Pass quando uma cláusula é satisfeita exclusivamente por assinatura Game Pass.
      const clauses = a.LicensingData?.SatisfyingEntitlementKeys || [];
      const hasStandaloneGamePass = clauses.some((item) => {
        const keys = item?.EntitlementKeys || [];
        return keys.length > 0 && keys.every((k) => GAME_PASS_PRODUCT_RE.test(k));
      });
      if (hasStandaloneGamePass) {
        return true;
      }
    }
  }
  return false;
}

function extractPrice(p) {
  for (const sku of p.DisplaySkuAvailabilities || []) {
    for (const a of sku.Availabilities || []) {
      if (!a.Actions?.includes('Purchase')) continue;
      const price = a.OrderManagementData?.Price;
      if (price && typeof price.ListPrice === 'number') {
        const rawEnd = validDate(a.Conditions?.EndDate);
        const endDate = rawEnd && !PLACEHOLDER_YEARS(rawEnd.getUTCFullYear()) ? rawEnd : null;
        return {
          list: price.ListPrice,
          msrp: price.MSRP,
          currency: price.CurrencyCode || 'BRL',
          endDate,
        };
      }
    }
  }
  return null;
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

function extractDownloadSize(p) {
  let maxXbox = 0;
  let maxAny = 0;
  for (const sku of p.DisplaySkuAvailabilities || []) {
    for (const pkg of sku.Sku?.Properties?.Packages || []) {
      const bytes = pkg?.MaxDownloadSizeInBytes;
      if (typeof bytes !== 'number' || bytes <= 0) continue;
      if (bytes > maxAny) maxAny = bytes;
      const isXbox = (pkg.PlatformDependencies || []).some((d) => d.PlatformName === 'Windows.Xbox');
      if (isXbox && bytes > maxXbox) maxXbox = bytes;
    }
  }
  const chosen = maxXbox || maxAny;
  return chosen > 0 ? chosen : null;
}

function pickImage(images, purposes) {
  for (const purpose of purposes) {
    const img = images.find((i) => i.ImagePurpose?.toLowerCase() === purpose.toLowerCase());
    if (img?.Uri) return img;
  }
  return null;
}

/** Extrai screenshots únicos da Microsoft Store (a API costuma duplicar entradas Desktop/N e Xbox/N). */
function extractScreenshots(images = [], limit = 8) {
  const seenHashes = new Set();
  const seenUris = new Set();
  const out = [];

  for (const img of images) {
    if (img?.ImagePurpose !== 'Screenshot' || !img.Uri) continue;

    const hash = img.UnscaledImageSHA256Hash || null;
    const normUri = img.Uri.replace(/^https?:/i, '').trim().toLowerCase();

    if ((hash && seenHashes.has(hash)) || seenUris.has(normUri)) continue;

    if (hash) seenHashes.add(hash);
    seenUris.add(normUri);

    out.push({
      thumb: imageUrl(img.Uri, { w: 640 }),
      full: imageUrl(img.Uri, { w: 1920 }),
    });

    if (out.length >= limit) break;
  }

  return out;
}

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
  'Puzzle & trivia': 'Quebra-cabeça e perguntas',
  'Racing & flying': 'Corrida e voo',
  'Role playing': 'RPG',
  Shooter: 'Tiro',
  Simulation: 'Simulação',
  Sports: 'Esportes',
  Strategy: 'Estratégia',
  Tools: 'Ferramentas',
  Word: 'Palavras',
};

const translateCategory = (c) => (c ? CATEGORY_PT[c] || c : null);

function slugify(text = '') {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractRelatedIds(relatedProducts = [], selfId, matcher, { limit = 20, fromEnd = false } = {}) {
  const seen = new Set();
  const ids = [];

  for (const r of relatedProducts) {
    if (!r?.RelatedProductId) continue;
    const type = String(r.RelationshipType || '').toLowerCase();
    if (!matcher(type)) continue;
    const id = String(r.RelatedProductId).trim().toUpperCase();
    if (!id || id === selfId || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }

  if (limit && ids.length > limit) {
    return fromEnd ? ids.slice(-limit) : ids.slice(0, limit);
  }
  return ids;
}

export function mapProduct(p) {
  const loc = p.LocalizedProperties?.[0] || {};
  const images = loc.Images || [];
  const market = p.MarketProperties?.[0] || {};

  const cover = pickImage(images, ['Poster', 'BoxArt', 'FeaturePromotionalSquareArt']);
  const hero = pickImage(images, ['SuperHeroArt', 'TitledHeroArt', 'BrandedKeyArt', 'Screenshot']);

  const allTime = (market.UsageData || []).find((u) => u.AggregateTimeSpan === 'AllTime');
  const classInd = (market.ContentRatings || []).find((r) => r.RatingSystem === 'DJCTQ' || r.RatingSystem === 'ClassInd');
  const { date, tba } = extractReleaseDate(p);
  const price = extractPrice(p);

  const rawAttributes = p.Properties?.Attributes || [];
  const hasXpaAttr = rawAttributes.some((a) => a.Name === 'XPA');
  const hasXpaSku = (p.DisplaySkuAvailabilities || []).some((s) =>
    Boolean(s.Sku?.Properties?.XboxXPA)
  );
  const playAnywhere = Boolean(hasXpaAttr || p.Properties?.XboxXPA || hasXpaSku);

  const featuresList = rawAttributes
    .map((a) => FEATURE_LABELS[a.Name])
    .filter(Boolean);
  if (playAnywhere && !featuresList.includes('Xbox Play Anywhere')) {
    featuresList.push('Xbox Play Anywhere');
  }
  const features = [...new Set(featuresList)];
  const cloudGaming = features.includes('Jogos na nuvem');

  const selfId = p.ProductId?.toUpperCase() || null;
  const relatedProducts = market.RelatedProducts || [];

  // Mantém bundleIds com até 8 itens para compatibilidade total com applyBundleInfo() e getGamePassStatus()
  const bundleIds = extractRelatedIds(relatedProducts, selfId, (t) => t === 'bundle', {
    limit: 8,
    fromEnd: false,
  });

  // Extends / addOnParent apontam diretamente para o jogo base principal; Parent lista componentes do pacote
  const extendsIds = extractRelatedIds(
    relatedProducts,
    selfId,
    (t) => t === 'extends' || t === 'addonparent',
    { limit: 6, fromEnd: false }
  );
  const rawParentIds = extractRelatedIds(relatedProducts, selfId, (t) => t === 'parent', {
    limit: 16,
    fromEnd: false,
  });
  const parentIds = [...new Set([...extendsIds, ...rawParentIds])].slice(0, 16);

  // Microsoft Store anexa novas edições ao final do array Bundle; pegar os 20 mais recentes garante edições ativas
  const recentBundleIds = extractRelatedIds(relatedProducts, selfId, (t) => t === 'bundle', {
    limit: 20,
    fromEnd: true,
  });
  const editionIds = [...new Set([...extendsIds, ...recentBundleIds, ...parentIds])].slice(0, 20);
  const addonIds = extractRelatedIds(
    relatedProducts,
    selfId,
    (t) => t === 'addon' || t === 'add-on',
    { limit: 20, fromEnd: true }
  );

  const isBundle = (p.DisplaySkuAvailabilities || []).some((s) => Boolean(s.Sku?.Properties?.IsBundle));

  return {
    id: p.ProductId,
    title: loc.ProductTitle || 'Jogo sem título',
    developer: loc.DeveloperName?.trim() || null,
    publisher: loc.PublisherName?.trim() || null,
    description: loc.ProductDescription || loc.ShortDescription || '',
    shortDescription: loc.ShortDescription || '',
    category: translateCategory(p.Properties?.Category),
    productKind: p.ProductKind || null,
    isBundle,
    hasDirectPrice: Boolean(price),
    releaseDate: date,
    releaseTba: tba,
    cover: cover ? imageUrl(cover.Uri, { w: 600 }) : null,
    coverIsSquare: cover ? cover.Width === cover.Height : false,
    hero: hero ? imageUrl(hero.Uri, { w: 1920 }) : null,
    cardHero: hero ? imageUrl(hero.Uri, { w: 640 }) : cover ? imageUrl(cover.Uri, { w: 600 }) : null,
    screenshots: extractScreenshots(images, 8),
    rating: allTime && allTime.RatingCount > 0 ? { average: allTime.AverageRating, count: allTime.RatingCount } : null,
    ageRating: classInd?.RatingId?.split(':')[1] || null,
    price,
    inGamePass: extractInGamePass(p),
    playAnywhere,
    cloudGaming,
    downloadSizeBytes: extractDownloadSize(p),
    platforms: extractPlatforms(p),
    features,
    bundleIds,
    parentIds,
    editionIds,
    addonIds,
    slug: slugify(loc.ProductTitle) || null,
    storeUrl: `https://www.xbox.com/pt-BR/games/store/${slugify(loc.ProductTitle) || 'jogo'}/${p.ProductId}`,
  };
}

function applyBundleInfo(game, bundles) {
  if (!bundles?.length) return game;
  const next = { ...game };

  if (next.releaseTba || !next.releaseDate) {
    const validDates = bundles
      .filter((b) => b.releaseDate && !b.releaseTba)
      .map((b) => b.releaseDate);

    if (validDates.length > 0) {
      validDates.sort((a, b) => a.getTime() - b.getTime());
      next.releaseDate = validDates[0];
      next.releaseTba = false;
    }
  }

  if (!next.price) {
    const priced = bundles
      .filter((b) => b.price && !/\bupgrade\b/i.test(b.title))
      .sort((a, b) => a.price.list - b.price.list)[0];
    if (priced) next.price = priced.price;
  }

  if (!next.inGamePass && bundles.some((b) => b.inGamePass)) {
    next.inGamePass = true;
  }

  if (!next.downloadSizeBytes) {
    const sized = bundles
      .map((b) => b.downloadSizeBytes)
      .filter((s) => typeof s === 'number' && s > 0)
      .sort((a, b) => b - a)[0];
    if (sized) next.downloadSizeBytes = sized;
  }

  return next;
}

export async function getGame(id, signal) {
  const url = `${CATALOG}/products?bigIds=${encodeURIComponent(id)}&market=${MARKET}&languages=${LANG}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Falha ao consultar a loja (HTTP ${res.status}).`);
  const data = await res.json();
  const product = data.Products?.[0];
  if (!product) throw new Error('Jogo não encontrado na Microsoft Store.');
  const game = mapProduct(product);
  setCachedProduct(game);

  // Se o jogo não tem data definida ou não tem preço (caso de hubs/jogos base), consulta as edições relacionadas
  if ((game.releaseTba || !game.price) && game.bundleIds?.length > 0) {
    try {
      const bundles = await getGamesByIds(game.bundleIds, signal);
      return applyBundleInfo(game, bundles);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      // Em caso de falha de rede secundária, mantém os dados originais
    }
  }

  return game;
}

/** Resolve datas de lançamento (e preços) de hubs/jogos sem data usando seus bundles relacionados em lote. */
export async function resolveMissingReleaseDates(games, signal) {
  const pending = (games || []).filter(
    (g) => (g.releaseTba || !g.releaseDate) && g.bundleIds?.length > 0
  );
  if (!pending.length) return games;

  const bundleIds = [...new Set(pending.flatMap((g) => g.bundleIds))].slice(0, 20);
  if (!bundleIds.length) return games;

  try {
    const bundles = await getGamesByIds(bundleIds, signal);
    const byId = new Map(bundles.map((b) => [b.id.toUpperCase(), b]));
    return games.map((g) => {
      if ((!g.releaseTba && g.releaseDate) || !g.bundleIds?.length) return g;
      const related = g.bundleIds.map((bid) => byId.get(bid)).filter(Boolean);
      return applyBundleInfo(g, related);
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    return games;
  }
}

const PRODUCT_CACHE_TTL_MS = 10 * 60 * 1000;
const productCache = new Map();

function getCachedProduct(id) {
  const key = id?.toUpperCase();
  if (!key) return null;
  const entry = productCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.at > PRODUCT_CACHE_TTL_MS) {
    productCache.delete(key);
    return null;
  }
  return entry.game;
}

function setCachedProduct(game) {
  if (!game?.id) return;
  productCache.set(game.id.toUpperCase(), { game, at: Date.now() });
}

async function fetchCatalogChunk(chunk, signal) {
  const url = `${CATALOG}/products?bigIds=${encodeURIComponent(chunk.join(','))}&market=${MARKET}&languages=${LANG}`;
  const res = await fetch(url, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  const mapped = (data.Products || []).map(mapProduct);
  for (const g of mapped) setCachedProduct(g);
  return mapped;
}

/** Busca vários jogos em lote (até 20 BigIds por requisição) na Microsoft Store. */
export async function getGamesByIds(ids, signal) {
  const unique = [...new Set((ids || []).map((id) => id?.toUpperCase()).filter(Boolean))];
  if (!unique.length) return [];

  const byId = new Map();
  const missing = [];

  for (const id of unique) {
    const cached = getCachedProduct(id);
    if (cached) {
      byId.set(id, cached);
    } else {
      missing.push(id);
    }
  }

  if (missing.length > 0) {
    const chunks = [];
    for (let i = 0; i < missing.length; i += 20) {
      chunks.push(missing.slice(i, i + 20));
    }

    const responses = await Promise.allSettled(
      chunks.map((chunk) => fetchCatalogChunk(chunk, signal))
    );

    for (const r of responses) {
      if (r.status === 'fulfilled') {
        for (const g of r.value) {
          if (g?.id) byId.set(g.id.toUpperCase(), g);
        }
      }
    }
  }

  return unique.map((id) => byId.get(id)).filter(Boolean);
}

const relatedEditionsCache = new Map();

const EMPTY_RELATED_EDITIONS = Object.freeze({
  baseGame: null,
  editions: [],
  addons: [],
  isHubPage: false,
  hasEarlyAccessOption: false,
  hasBetterDealOption: false,
});

function normalizeRelatedTitle(title = '') {
  return title
    .toLowerCase()
    .replace(/[®™©]/g, '')
    .replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ')
    .trim();
}

function normalizeEditionStem(title = '') {
  return title
    .toLowerCase()
    .replace(/[®™©]/g, '')
    .replace(/\s*\((windows|pc|xbox[^)]*|upgrade)\)/gi, '')
    .replace(/^(?:pr[eé]-?venda|pre-order)\s+(?:de\s+|da\s+|do\s+)?/i, '')
    .replace(
      /^(?:(?:edi[cç][aã]o|edition|vers[aã]o|version|pacote|bundle|upgrade)\s+(?:padr[aã]o|standard|deluxe|digital\s+deluxe|digital\s+premium|premium(?:\s+plus)?|ultimate|gold|cofre|vault|collector'?s?|definitive|definitiva|complete|completa|especial|special)|(?:(?:digital\s+)?(?:padr[aã]o|standard|deluxe|premium(?:\s+plus)?|ultimate|gold|collector'?s?|definitive|definitiva|complete|completa)\s+(?:edition|edi[cç][aã]o|version|vers[aã]o|upgrade))|upgrade\s+(?:premium|deluxe|ultimate))\s+(?:de|da|do|of)\s+/i,
      ''
    )
    .replace(
      /\s*[-–—:]\s*(edi[cç][aã]o|edition|vers[aã]o|version|ultimate|deluxe|standard|padr[aã]o|cofre|vault|premium|gold|collector|definitive|definitiva|complete|completa|pacote|bundle|windows|xbox|pc|digital|pre-?order|pr[eé]-?venda|upgrade).*$/i,
      ''
    )
    .replace(
      /\s+(?:digital\s+)?(?:standard|padr[aã]o|deluxe|premium(?:\s+plus)?|ultimate|gold|cofre|vault|collector'?s?|definitive|definitiva|complete|completa|day\s+one|goty|pre-?order)\s+(?:edition|edi[cç][aã]o|version|vers[aã]o|upgrade)(?:\s+upgrade)?$/i,
      ''
    )
    .replace(
      /\s+(?:edi[cç][aã]o|edition)\s+(?:padr[aã]o|standard|deluxe|premium(?:\s+plus)?|ultimate|gold|definitive|definitiva|complete|completa|cofre|vault|digital(?:\s+deluxe|\s+premium)?)(?:\s+upgrade)?$/i,
      ''
    )
    .replace(/[^a-z0-9\u00c0-\u024f]+/g, ' ')
    .trim();
}

function isUpgradeTitle(title = '') {
  return (
    /\b(?:upgrade|atualiza[cç][aã]o)\b/i.test(title) &&
    !/\b(?:cross-?gen|gerac[aã]o|next-?gen|smart\s+delivery)\b/i.test(title)
  );
}

function isTrialOrUtilityTitle(title = '') {
  return /\b(?:beta|demo|teste\s+gr[aá]tis|free\s+trial|unlock\s+key|pre-?order\s+unlock|acesso\s+gratuito)\b/i.test(
    title
  );
}

function isCompanionOnlyTitle(title = '') {
  return /\b(?:artbook|soundtrack|trilha\s+sonora|livro\s+de\s+arte)\b/i.test(title);
}

function classifyEditionTier(title = '') {
  const t = title.toLowerCase();
  if (
    /\b(?:trilogy|trilogia|anthology|antologia|collection|cole[cç][aã]o|quadrilogy|saga)\b/i.test(t) ||
    /\s+\+\s+/.test(title) ||
    /\b(?:bundle|pacote)\b.*\b(?:and|e)\b/i.test(t) ||
    /\b(?:and|e)\s+[a-z0-9].*\b(?:bundle|pacote|editions?)\b/i.test(t)
  ) {
    return { tierRank: 5, tierLabel: 'Coleção' };
  }
  if (
    /\b(?:ultimate|definitive|definitiva|complete|completa|goty|game\s+of\s+the\s+year|collector'?s?|colecionador|all-in|legendary|lend[aá]ria|anniversary|anivers[aá]rio)\b/i.test(
      t
    )
  ) {
    return { tierRank: 4, tierLabel: 'Ultimate' };
  }
  if (/\b(?:premium|gold|ouro|cofre|vault|platinum|platina|royal|imperial|sovereign)\b/i.test(t)) {
    return { tierRank: 3, tierLabel: 'Premium' };
  }
  if (/\b(?:deluxe|special|especial|limited|limitada|day\s+one|launch|champion|campe[aã]o)\b/i.test(t)) {
    return { tierRank: 2, tierLabel: 'Deluxe' };
  }
  if (/\b(?:cross-?gen|multigera[cç][aã]o|bundle|pacote)\b/i.test(t) && !/\b(?:standard|padr[aã]o)\b/i.test(t)) {
    return { tierRank: 1, tierLabel: 'Pacote' };
  }
  return { tierRank: 0, tierLabel: 'Padrão' };
}

function isPcOnlyGame(item) {
  const platforms = item?.platforms || [];
  if (platforms.length > 0 && platforms.every((pl) => pl === 'PC')) return true;
  return /\((?:windows|pc)\)\s*$/i.test(item?.title || '');
}

function platformBucket(item) {
  return isPcOnlyGame(item) ? 'pc' : 'console';
}

function pickPreferredCandidate(a, b, currentId) {
  const aCurr = a.id.toUpperCase() === currentId;
  const bCurr = b.id.toUpperCase() === currentId;
  if (aCurr !== bCurr) return aCurr ? a : b;

  const aPrice = a.price?.list ?? Infinity;
  const bPrice = b.price?.list ?? Infinity;
  if (aPrice !== bPrice) return aPrice < bPrice ? a : b;

  const aDated = Boolean(a.releaseDate && !a.releaseTba);
  const bDated = Boolean(b.releaseDate && !b.releaseTba);
  if (aDated !== bDated) return aDated ? a : b;

  if (aDated && bDated && a.releaseDate.getTime() !== b.releaseDate.getTime()) {
    return a.releaseDate.getTime() < b.releaseDate.getTime() ? a : b;
  }

  return a;
}

/**
 * Hidrata edições relacionadas, upgrades e DLCs/complementos de um jogo
 * reutilizando getGamesByIds() e cache em memória de 10 minutos.
 */
export async function getRelatedEditions(game, signal) {
  const selfId = game?.id?.toUpperCase();
  if (!selfId) return EMPTY_RELATED_EDITIONS;

  const cached = relatedEditionsCache.get(selfId);
  if (cached && Date.now() - cached.at < PRODUCT_CACHE_TTL_MS) {
    return cached.data;
  }

  const directIds = [
    ...new Set([
      ...(game.editionIds || []),
      ...(game.addonIds || []),
      ...(game.bundleIds || []),
    ]),
  ]
    .map((id) => id?.toUpperCase())
    .filter((id) => id && id !== selfId)
    .slice(0, 20);

  if (directIds.length === 0) {
    relatedEditionsCache.set(selfId, { data: EMPTY_RELATED_EDITIONS, at: Date.now() });
    return EMPTY_RELATED_EDITIONS;
  }

  const firstBatch = await getGamesByIds(directIds, signal);
  if (signal?.aborted) return EMPTY_RELATED_EDITIONS;
  const poolById = new Map();
  for (const item of firstBatch) {
    if (item?.id) poolById.set(item.id.toUpperCase(), item);
  }

  // Descobre hub/jogo base pai quando a página atual é uma edição específica (Standard/Deluxe/Premium) ou DLC
  let parentHub = null;
  for (const pid of game.parentIds || []) {
    const candidate = poolById.get(pid.toUpperCase());
    if (candidate && candidate.productKind === 'Game' && !candidate.isBundle) {
      parentHub = candidate;
      break;
    }
  }

  // Se houver um hub pai (para listar edições irmãs) ou pacotes ativos cujos DLCs ainda não foram hidratados,
  // faz no máximo 1 chamada em lote complementar (até 20 IDs, reaproveitando cache em memória)
  const secondaryIds = [];
  const seenSecondary = new Set([selfId, ...poolById.keys()]);

  const enqueue = (ids, cap) => {
    let added = 0;
    for (const rawId of ids || []) {
      const id = rawId?.toUpperCase();
      if (!id || seenSecondary.has(id)) continue;
      seenSecondary.add(id);
      secondaryIds.push(id);
      added += 1;
      if (secondaryIds.length >= 20 || (cap && added >= cap)) break;
    }
  };

  if (parentHub) {
    // Prioriza os IDs mais recentes do hub (Microsoft Store anexa novas edições ao final)
    enqueue([...(parentHub.editionIds || [])].reverse(), 18);
    enqueue([...(parentHub.addonIds || [])].reverse(), 6);
  }

  // Coleta DLCs/Upgrades embutidos nas edições pagas do mesmo jogo (ignora coletâneas multi-jogo tier 5 para não vazar outros jogos)
  const pricedBundles = firstBatch
    .filter(
      (item) =>
        item?.hasDirectPrice &&
        item.productKind === 'Game' &&
        item.isBundle &&
        classifyEditionTier(item.title).tierRank < 5 &&
        item.parentIds?.length > 0 &&
        item.parentIds.length <= 12
    )
    .sort((a, b) => a.parentIds.length - b.parentIds.length);

  for (const b of pricedBundles) {
    enqueue(b.parentIds, 8);
    if (secondaryIds.length >= 20) break;
  }

  if (secondaryIds.length > 0 && !signal?.aborted) {
    try {
      const secondBatch = await getGamesByIds(secondaryIds, signal);
      if (signal?.aborted) return EMPTY_RELATED_EDITIONS;
      for (const item of secondBatch) {
        if (item?.id) poolById.set(item.id.toUpperCase(), item);
      }
      // Aproveita sem custo extra quaisquer DLCs já aquecidos no cache em memória pelos bundles do mesmo jogo
      for (const item of secondBatch) {
        if (
          !item?.hasDirectPrice ||
          item.productKind !== 'Game' ||
          !item.isBundle ||
          classifyEditionTier(item.title).tierRank >= 5
        ) {
          continue;
        }
        for (const pid of item.parentIds || []) {
          const key = pid?.toUpperCase();
          if (!key || key === selfId || poolById.has(key)) continue;
          const cachedItem = getCachedProduct(key);
          if (cachedItem) poolById.set(key, cachedItem);
        }
      }
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
    }
  }

  // Proteção contra hubs de franquia gigante (ex: Call of Duty HQ) para não misturar títulos diferentes da franquia
  const isMegaFranchiseHub = Boolean(
    parentHub &&
      !parentHub.hasDirectPrice &&
      (parentHub.editionIds?.length || 0) >= 20 &&
      game.isBundle
  );
  const currentStem = normalizeEditionStem(game.title);
  const hubStem = parentHub ? normalizeEditionStem(parentHub.title) : '';
  const shouldFilterByStem = Boolean(
    isMegaFranchiseHub && currentStem && hubStem && currentStem !== hubStem && currentStem.startsWith(hubStem)
  );

  // Monta universo de candidatos compráveis (incluindo a própria página se ela tiver preço direto)
  const allCandidates = [...poolById.values()];
  if (game.hasDirectPrice && game.price) {
    allCandidates.push(game);
  }

  const purchasable = allCandidates.filter((item) => {
    if (!item?.id || !item.hasDirectPrice || !item.price || typeof item.price.list !== 'number') {
      return false;
    }
    if (shouldFilterByStem && item.id.toUpperCase() !== selfId) {
      const itemStem = normalizeEditionStem(item.title);
      if (itemStem && !itemStem.includes(currentStem) && !currentStem.includes(itemStem)) {
        return false;
      }
    }
    return true;
  });

  const baseProductId =
    parentHub?.id?.toUpperCase() ||
    (!game.isBundle && game.productKind === 'Game' ? selfId : null);

  // Estima o MSRP de referência da edição padrão para distinguir Upgrades puros de edições completas mal nomeadas
  const nonUpgradeGames = purchasable.filter((item) => {
    if (item.productKind !== 'Game') return false;
    if (
      baseProductId &&
      item.isBundle &&
      item.parentIds?.length > 0 &&
      !item.parentIds.includes(baseProductId)
    ) {
      return false;
    }
    return (
      !isUpgradeTitle(item.title) &&
      !isTrialOrUtilityTitle(item.title) &&
      !isCompanionOnlyTitle(item.title)
    );
  });
  const baseGameCandidates = nonUpgradeGames
    .filter((item) => classifyEditionTier(item.title).tierRank <= 1)
    .sort((a, b) => (a.price.msrp || a.price.list) - (b.price.msrp || b.price.list));
  const referenceBaseMsrp =
    baseGameCandidates[0]?.price?.msrp ||
    baseGameCandidates[0]?.price?.list ||
    nonUpgradeGames[0]?.price?.msrp ||
    0;

  const rawEditions = [];
  const rawAddons = [];

  for (const item of purchasable) {
    const titleIsUpgrade = isUpgradeTitle(item.title);
    const isGameKind = item.productKind === 'Game';
    const itemMsrp = item.price.msrp || item.price.list;

    // Bundle que não inclui o jogo base (ex: pacote apenas de expansão + artbook) pertence a DLCs/Complementos
    const isDlcOnlyBundle = Boolean(
      baseProductId &&
        item.isBundle &&
        item.parentIds?.length > 0 &&
        !item.parentIds.includes(baseProductId)
    );

    const isPureUpgrade =
      titleIsUpgrade &&
      (!isGameKind ||
        isDlcOnlyBundle ||
        (referenceBaseMsrp > 0
          ? itemMsrp < referenceBaseMsrp * 0.85
          : /^\s*(?:pacote\s+de\s+)?upgrade\b|\(upgrade\)\s*$/i.test(item.title)));

    if (
      isGameKind &&
      !isDlcOnlyBundle &&
      !isPureUpgrade &&
      !isTrialOrUtilityTitle(item.title) &&
      !isCompanionOnlyTitle(item.title)
    ) {
      rawEditions.push(item);
    } else if (
      isPureUpgrade ||
      isDlcOnlyBundle ||
      item.productKind === 'Durable' ||
      item.productKind === 'Consumable' ||
      (isGameKind && isCompanionOnlyTitle(item.title))
    ) {
      if (!isTrialOrUtilityTitle(item.title)) {
        rawAddons.push({ ...item, isUpgrade: isPureUpgrade, isDlcBundle: isDlcOnlyBundle });
      }
    }
  }

  // Deduplica edições por título normalizado + plataforma (mantendo Xbox e PC separados quando ambos existem)
  const dedupeList = (items, includePlatform) => {
    const map = new Map();
    for (const item of items) {
      const key = `${normalizeRelatedTitle(item.title)}::${includePlatform ? platformBucket(item) : 'all'}`;
      const existing = map.get(key);
      map.set(key, existing ? pickPreferredCandidate(existing, item, selfId) : item);
    }
    return [...map.values()];
  };

  const uniqueEditions = dedupeList(rawEditions, true);
  const uniqueAddons = dedupeList(rawAddons, false);

  // Define a edição padrão de referência para calcular Acesso Antecipado (-Xd) e "Melhor que a Padrão"
  const primaryStem = normalizeEditionStem(parentHub?.title || game.title);
  const matchesPrimaryStem = (item) => {
    if (!primaryStem) return false;
    const norm = normalizeRelatedTitle(item.title);
    const stem = normalizeEditionStem(item.title);
    return stem === primaryStem || norm.includes(primaryStem);
  };
  const hasConsoleEdition = uniqueEditions.some((e) => !isPcOnlyGame(e));
  const standardCandidates = uniqueEditions
    .filter((e) => classifyEditionTier(e.title).tierRank < 5)
    .filter((e) => !hasConsoleEdition || !isPcOnlyGame(e))
    .sort((a, b) => {
      const aMatch = matchesPrimaryStem(a);
      const bMatch = matchesPrimaryStem(b);
      if (aMatch !== bMatch) return aMatch ? -1 : 1;
      const tierDiff = classifyEditionTier(a.title).tierRank - classifyEditionTier(b.title).tierRank;
      if (tierDiff !== 0) return tierDiff;
      const msrpDiff = (a.price.msrp || a.price.list) - (b.price.msrp || b.price.list);
      if (msrpDiff !== 0) return msrpDiff;
      if (a.isBundle !== b.isBundle) return a.isBundle ? 1 : -1;
      return a.price.list - b.price.list;
    });

  const referenceEdition = standardCandidates[0] || uniqueEditions[0] || null;
  const referenceTierRank = referenceEdition ? classifyEditionTier(referenceEdition.title).tierRank : 0;
  const referenceMsrp = referenceEdition ? referenceEdition.price?.msrp || referenceEdition.price?.list || 0 : 0;

  const baseReleaseDate =
    (referenceEdition?.releaseDate && !referenceEdition.releaseTba && referenceEdition.releaseDate) ||
    (parentHub?.releaseDate && !parentHub.releaseTba && parentHub.releaseDate) ||
    (!game.hasDirectPrice && game.releaseDate && !game.releaseTba && game.releaseDate) ||
    null;

  const nowMs = Date.now();
  const isUpcomingBase = Boolean(baseReleaseDate && baseReleaseDate.getTime() > nowMs);

  const enrichItem = (item, { isAddon = false } = {}) => {
    const isCurrent = item.id.toUpperCase() === selfId;
    const pcOnly = isPcOnlyGame(item);
    let { tierRank, tierLabel } = isAddon
      ? {
          tierRank: item.isUpgrade ? 0 : 1,
          tierLabel: item.isUpgrade ? 'Upgrade' : item.isDlcBundle ? 'Pacote DLC' : 'DLC',
        }
      : classifyEditionTier(item.title);

    // Edições bundle nomeadas com expansão (ex: "Shadow of the Erdtree Edition", "Craaghelm Edition")
    // que custam mais no preço cheio que a edição base sobem para tier 1 ("Edição + DLC")
    if (
      !isAddon &&
      tierRank === 0 &&
      referenceEdition &&
      item.id.toUpperCase() !== referenceEdition.id.toUpperCase() &&
      item.isBundle &&
      !/\b(?:standard|padr[aã]o)\b/i.test(item.title) &&
      referenceMsrp > 0 &&
      (item.price.msrp || item.price.list) > referenceMsrp * 1.05
    ) {
      tierRank = 1;
      tierLabel = 'Edição + DLC';
    }

    const discountPercent =
      item.price.msrp > item.price.list && item.price.msrp > 0
        ? Math.round((1 - item.price.list / item.price.msrp) * 100)
        : 0;

    let earlyAccessDays = 0;
    if (isUpcomingBase && baseReleaseDate && item.releaseDate && !item.releaseTba) {
      const diffDays = Math.round((baseReleaseDate.getTime() - item.releaseDate.getTime()) / 86400000);
      if (diffDays >= 1 && diffDays <= 14) {
        earlyAccessDays = diffDays;
      }
    }

    let isBetterDealThanBase = false;
    let priceDiffVsBase = null;
    if (
      !isAddon &&
      referenceEdition &&
      item.id.toUpperCase() !== referenceEdition.id.toUpperCase() &&
      referenceEdition.price?.list > 0 &&
      item.price.list > 0 &&
      (item.price.msrp || item.price.list) >= referenceMsrp &&
      tierRank > referenceTierRank &&
      (!hasConsoleEdition || !pcOnly)
    ) {
      priceDiffVsBase = item.price.list - referenceEdition.price.list;
      if (priceDiffVsBase <= 0) {
        isBetterDealThanBase = true;
      }
    }

    return {
      ...item,
      isCurrent,
      isAddon,
      isUpgrade: Boolean(item.isUpgrade),
      isPcOnly: pcOnly,
      tierRank,
      tierLabel,
      discountPercent,
      earlyAccessDays,
      isBetterDealThanBase,
      priceDiffVsBase,
    };
  };

  const editions = uniqueEditions
    .map((e) => enrichItem(e, { isAddon: false }))
    .sort((a, b) => {
      if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;
      if (a.isPcOnly !== b.isPcOnly) return a.isPcOnly ? 1 : -1;
      const msrpDiff = (a.price.msrp || a.price.list) - (b.price.msrp || b.price.list);
      if (msrpDiff !== 0) return msrpDiff;
      return a.price.list - b.price.list;
    });

  const addons = uniqueAddons
    .map((a) => enrichItem(a, { isAddon: true }))
    .sort((a, b) => {
      if (a.isUpgrade !== b.isUpgrade) return a.isUpgrade ? -1 : 1;
      if (a.earlyAccessDays !== b.earlyAccessDays) return b.earlyAccessDays - a.earlyAccessDays;
      if (a.discountPercent !== b.discountPercent) return b.discountPercent - a.discountPercent;
      return (b.price.msrp || b.price.list) - (a.price.msrp || a.price.list);
    });

  const result = {
    baseGame: referenceEdition || parentHub || null,
    editions,
    addons,
    isHubPage: !game.hasDirectPrice,
    hasEarlyAccessOption:
      editions.some((e) => e.earlyAccessDays > 0) || addons.some((a) => a.earlyAccessDays > 0),
    hasBetterDealOption: editions.some((e) => e.isBetterDealThanBase),
  };

  if (!signal?.aborted) {
    relatedEditionsCache.set(selfId, { data: result, at: Date.now() });
  }
  return result;
}

export const REGIONAL_MARKETS = [
  { code: 'NZ', name: 'Nova Zelândia', flag: '🇳🇿', timeZone: 'Pacific/Auckland' },
  { code: 'JP', name: 'Japão', flag: '🇯🇵', timeZone: 'Asia/Tokyo' },
  { code: 'GB', name: 'Reino Unido', flag: '🇬🇧', timeZone: 'Europe/London' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', timeZone: 'America/New_York' },
];

const regionalCache = new Map();

async function fetchMarketRelease(id, market, signal) {
  const url = `${CATALOG}/products?bigIds=${encodeURIComponent(id)}&market=${market}&languages=en-us`;
  const res = await fetch(url, { signal });
  if (!res.ok) return null;
  const data = await res.json();
  const product = data.Products?.[0];
  if (!product) return null;
  let rel = extractReleaseDate(product);

  // Fallback para bundles caso o hub não tenha a data no mercado
  if (rel.tba) {
    const relatedIds = (product.MarketProperties?.[0]?.RelatedProducts || [])
      .filter((r) => r.RelationshipType === 'Bundle')
      .map((r) => r.RelatedProductId)
      .slice(0, 5);

    if (relatedIds.length > 0) {
      try {
        const bUrl = `${CATALOG}/products?bigIds=${encodeURIComponent(relatedIds.join(','))}&market=${market}&languages=en-us`;
        const bRes = await fetch(bUrl, { signal });
        if (bRes.ok) {
          const bData = await bRes.json();
          const validDates = (bData.Products || [])
            .map(extractReleaseDate)
            .filter((b) => b.date && !b.tba)
            .map((b) => b.date);

          if (validDates.length > 0) {
            validDates.sort((a, b) => a.getTime() - b.getTime());
            rel = { date: validDates[0], tba: false };
          }
        }
      } catch {
        // Ignora erros no fallback
      }
    }
  }

  return rel.date;
}

/**
 * Consulta o horário de lançamento internacional para verificar o Truque da Nova Zelândia e horários mundiais.
 */
export async function getRegionalReleases(id, brazilDate, signal) {
  if (!id || !brazilDate) return null;

  const cacheKey = `${id}_${brazilDate.getTime()}`;
  if (regionalCache.has(cacheKey)) {
    return regionalCache.get(cacheKey);
  }

  const promises = REGIONAL_MARKETS.map(async (region) => {
    try {
      const date = await fetchMarketRelease(id, region.code, signal);
      return { ...region, date };
    } catch {
      return { ...region, date: null };
    }
  });

  const regions = await Promise.all(promises);
  if (signal?.aborted) return null;
  const nz = regions.find((r) => r.code === 'NZ');

  let isSimultaneous = false;
  let hoursAheadOfBrazil = 0;
  let canUseNewZealandTrick = false;

  if (nz?.date && brazilDate) {
    const diffMs = brazilDate.getTime() - nz.date.getTime();
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    if (Math.abs(diffHours) <= 1) {
      isSimultaneous = true;
    } else if (diffHours > 1) {
      canUseNewZealandTrick = true;
      hoursAheadOfBrazil = diffHours;
    }
  }

  const result = {
    regions,
    nzRelease: nz?.date || null,
    isSimultaneous,
    canUseNewZealandTrick,
    hoursAheadOfBrazil,
  };

  regionalCache.set(cacheKey, result);
  return result;
}
