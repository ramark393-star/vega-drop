/**
 * VegaDrop Isolated Multi-Router Architecture
 * Dedicated routers per portal/app/website with role session isolation,
 * high-traffic fetch retry, and area-based language switching (en/te/hi).
 */

export const SUPPORTED_LANGUAGES = ['en', 'te', 'hi'];

const AREA_LANGUAGE_MAP = {
  vijayawada: 'te',
  guntur: 'te',
  hyderabad: 'te',
  visakhapatnam: 'te',
  tirupati: 'te',
  delhi: 'hi',
  jaipur: 'hi',
  lucknow: 'hi',
  indore: 'hi',
  patna: 'hi'
};

export function resolveLanguageByArea(area = '') {
  const normalized = String(area).trim().toLowerCase();
  return AREA_LANGUAGE_MAP[normalized] || 'en';
}

export function setPortalLanguage(roleKey, langOrArea, isArea = false) {
  const lang = isArea ? resolveLanguageByArea(langOrArea) : langOrArea;
  const safeLang = SUPPORTED_LANGUAGES.includes(lang) ? lang : 'en';
  try {
    sessionStorage.setItem(`vega_lang_${roleKey}`, safeLang);
  } catch (_) {}
  return safeLang;
}

export function getPortalLanguage(roleKey) {
  try {
    const saved = sessionStorage.getItem(`vega_lang_${roleKey}`);
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en';
  } catch (_) {
    return 'en';
  }
}

export async function highTrafficFetch(url, options = {}, { retries = 3, baseDelayMs = 300 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt === retries) break;
      const jitter = Math.floor(Math.random() * 120);
      const delay = baseDelayMs * Math.pow(2, attempt) + jitter;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

class BaseIsolatedRouter {
  constructor(name, roleKey, basePath, routes = {}) {
    this.name = name;
    this.roleKey = roleKey;
    this.basePath = basePath;
    this.routes = routes;
    this.sessionKey = `vega_session_${roleKey}`;
  }

  getSession() {
    try {
      const raw = sessionStorage.getItem(this.sessionKey);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  setSession(payload) {
    const isolated = { ...payload, role: this.roleKey, updatedAt: Date.now() };
    sessionStorage.setItem(this.sessionKey, JSON.stringify(isolated));
    return isolated;
  }

  clearSession() {
    sessionStorage.removeItem(this.sessionKey);
  }

  switchLanguageByArea(area) {
    return setPortalLanguage(this.roleKey, area, true);
  }

  getLanguage() {
    return getPortalLanguage(this.roleKey);
  }

  async fetchWithRetry(endpoint, options = {}, retryConfig = {}) {
    return highTrafficFetch(`${this.basePath}${endpoint}`, {
      ...options,
      headers: {
        ...(options.headers || {}),
        'X-Vega-Role': this.roleKey,
        'X-Vega-Lang': this.getLanguage()
      }
    }, retryConfig);
  }

  resolve(path) {
    return this.routes[path] || this.routes['/'] || null;
  }
}

export const CustomerRouter = new BaseIsolatedRouter('CustomerRouter', 'customer', '/customer', {
  '/': 'customer-home',
  '/cart': 'customer-cart',
  '/orders': 'customer-orders'
});

export const RiderRouter = new BaseIsolatedRouter('RiderRouter', 'rider', '/rider', {
  '/': 'rider-dashboard',
  '/tasks': 'rider-active-tasks',
  '/earnings': 'rider-earnings'
});

export const ShopRouter = new BaseIsolatedRouter('ShopRouter', 'shop', '/shop', {
  '/': 'shop-storefront',
  '/inventory': 'shop-inventory',
  '/settlements': 'shop-settlements'
});

export const LocalVendorRouter = new BaseIsolatedRouter('LocalVendorRouter', 'local-vendor', '/vendor', {
  '/': 'vendor.html',
  '/essentials': 'vendor-essentials',
  '/routing': 'vendor-order-routing'
});

export const AdminRouter = new BaseIsolatedRouter('AdminRouter', 'admin', '/admin', {
  '/': 'admin.html',
  '/audit': 'admin-audit',
  '/controls': 'admin-controls'
});

export const SupportHiringRouter = new BaseIsolatedRouter('SupportHiringRouter', 'support-hiring', '/support-hiring', {
  '/': 'support-center',
  '/tickets': 'support-tickets',
  '/careers': 'hiring-portal'
});

export const AdsRouter = new BaseIsolatedRouter('AdsRouter', 'ads', '/ads', {
  '/': 'ads-manager',
  '/campaigns': 'ads-campaigns'
});

export const DesignRouter = new BaseIsolatedRouter('DesignRouter', 'design', '/design', {
  '/': 'design-system',
  '/tokens': 'design-tokens'
});

export const ErrorRouter = new BaseIsolatedRouter('ErrorRouter', 'error', '/error', {
  '/': 'error-boundary',
  '/404': 'not-found',
  '/503': 'high-traffic-fallback'
});

export const DevBuildRouter = new BaseIsolatedRouter('DevBuildRouter', 'dev-build', '/dev', {
  '/': 'build-status',
  '/health': 'service-health'
});

export const VegaMultiRouter = {
  CustomerRouter,
  RiderRouter,
  ShopRouter,
  LocalVendorRouter,
  AdminRouter,
  SupportHiringRouter,
  AdsRouter,
  DesignRouter,
  ErrorRouter,
  DevBuildRouter
};

export default VegaMultiRouter;
