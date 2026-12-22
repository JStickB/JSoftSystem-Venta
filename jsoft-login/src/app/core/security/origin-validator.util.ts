interface BrowserOriginInstance {
  readonly opaque: boolean;
  isSameOrigin(other: BrowserOriginInstance): boolean;
  isSameSite(other: BrowserOriginInstance): boolean;
}

interface BrowserOriginConstructor {
  from(value: unknown): BrowserOriginInstance;
}

const ALLOWED_INTERNAL_PREFIXES = [
  '/dashboard',
  '/ventas',
  '/cobranzas',
  '/productos',
  '/inventario',
  '/proveedores',
  '/compras',
  '/clientes',
  '/ofertas',
  '/usuarios',
  '/configuracion',
] as const;

function getOriginApi(): BrowserOriginConstructor | null {
  const candidate = (globalThis as Record<string, unknown>)['Origin'];
  if (candidate && typeof (candidate as BrowserOriginConstructor).from === 'function') {
    return candidate as BrowserOriginConstructor;
  }
  return null;
}

// Comparo orígenes de forma estricta usando la API nativa Origin (con fallback seguro a URL rechazando "null")
export function isSameOriginUrl(candidateUrl: string, trustedBaseUrl: string): boolean {
  if (!candidateUrl || !trustedBaseUrl) return false;

  try {
    const baseHref = typeof window !== 'undefined' ? window.location.href : trustedBaseUrl;
    const resolvedCandidate = new URL(candidateUrl, baseHref).href;
    const resolvedTrusted = new URL(trustedBaseUrl).href;

    const OriginCtor = getOriginApi();
    if (OriginCtor) {
      const candidateOrigin = OriginCtor.from(resolvedCandidate);
      const trustedOrigin = OriginCtor.from(resolvedTrusted);
      return !candidateOrigin.opaque && candidateOrigin.isSameOrigin(trustedOrigin);
    }

    const parsedCandidate = new URL(resolvedCandidate);
    const parsedTrusted = new URL(resolvedTrusted);
    return parsedCandidate.origin !== 'null' && parsedCandidate.origin === parsedTrusted.origin;
  } catch {
    return false;
  }
}

// Sanitizo rutas de retorno post-login para evitar Open Redirect (solo permito rutas internas del ERP)
export function sanitizeInternalReturnUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '/dashboard';
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return '/dashboard';
  }

  const isAllowed = ALLOWED_INTERNAL_PREFIXES.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`),
  );
  return isAllowed ? trimmed : '/dashboard';
}
