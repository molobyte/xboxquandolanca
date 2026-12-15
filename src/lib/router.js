import { useEffect, useState } from 'react';
import { RELEASE_FILTERS } from './releaseCalendar.js';

export const PORTAL_SECTIONS = ['geral', 'lancamentos', 'ofertas', 'gamepass', 'ferramentas'];
export { RELEASE_FILTERS };

const NAV_EVENT = 'xbox-route-change';

/**
 * Roteador SPA com URLs limpas (History API) para suportar Open Graph dinâmico
 * em WhatsApp/Discord/X, mantendo 100% de compatibilidade com links legados em hash (#/...).
 *   /                                   -> home (seção geral)
 *   /?secao=lancamentos                 -> home (seção específica)
 *   /?secao=lancamentos&filtro=gamepass -> home (lançamentos com filtro sincronizado)
 *   /jogo/<ID>                          -> página do jogo
 *   /recapTGA2026                       -> postagem especial do The Game Awards 2026 (rota direta)
 */
function parsePathAndQuery(path = '/', query = '') {
  if (/^\/recaptga2026\/?$/i.test(path)) {
    return { name: 'recap-tga-2026', section: 'geral', releaseFilter: 'all' };
  }

  const game = path.match(/^\/jogo\/([A-Za-z0-9]{12})\/?$/);
  if (game) return { name: 'game', id: game[1].toUpperCase(), section: 'geral', releaseFilter: 'all' };

  const params = new URLSearchParams(query);
  const sec = params.get('secao');
  const section = PORTAL_SECTIONS.includes(sec) ? sec : 'geral';
  const rawFilter = params.get('filtro');
  const releaseFilter =
    section === 'lancamentos' && RELEASE_FILTERS.includes(rawFilter) ? rawFilter : 'all';

  return { name: 'home', section, releaseFilter };
}

function getCurrentRoute() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#/')) {
    const raw = hash.replace(/^#/, '');
    const [path, query = ''] = raw.split('?');
    return parsePathAndQuery(path || '/', query);
  }
  return parsePathAndQuery(window.location.pathname || '/', window.location.search || '');
}

function normalizeLegacyHashUrl() {
  const hash = window.location.hash || '';
  if (!hash.startsWith('#/')) return;
  const cleanTarget = hash.replace(/^#/, '') || '/';
  try {
    window.history.replaceState({}, '', cleanTarget);
  } catch {
    // Ignora caso o ambiente não suporte replaceState
  }
}

export function useRoute() {
  const [route, setRoute] = useState(() => {
    normalizeLegacyHashUrl();
    return getCurrentRoute();
  });

  useEffect(() => {
    const onChange = () => {
      normalizeLegacyHashUrl();
      const next = getCurrentRoute();
      setRoute((prev) => {
        if (prev.name !== next.name || prev.id !== next.id) {
          window.scrollTo(0, 0);
        }
        return next;
      });
    };

    window.addEventListener('popstate', onChange);
    window.addEventListener('hashchange', onChange);
    window.addEventListener(NAV_EVENT, onChange);
    return () => {
      window.removeEventListener('popstate', onChange);
      window.removeEventListener('hashchange', onChange);
      window.removeEventListener(NAV_EVENT, onChange);
    };
  }, []);

  return route;
}

export function navigate(path, options = {}) {
  const { replace = false } = options;
  const target = path && path.startsWith('/') ? path : `/${path || ''}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current === target && !window.location.hash) return;
  try {
    if (replace) {
      window.history.replaceState({}, '', target);
    } else {
      window.history.pushState({}, '', target);
    }
    window.dispatchEvent(new Event(NAV_EVENT));
  } catch {
    window.location.hash = target;
  }
}

export const gamePath = (id) => `/jogo/${id}`;
export function sectionPath(section, options = {}) {
  if (!section || section === 'geral') return '/';
  const params = new URLSearchParams();
  params.set('secao', section);
  if (
    section === 'lancamentos' &&
    options.filter &&
    options.filter !== 'all' &&
    RELEASE_FILTERS.includes(options.filter)
  ) {
    params.set('filtro', options.filter);
  }
  return `/?${params.toString()}`;
}
export const RECAP_TGA_2026_PATH = '/recapTGA2026';
