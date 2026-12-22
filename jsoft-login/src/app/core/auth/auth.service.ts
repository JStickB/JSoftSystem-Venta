import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { ApiResult, extractApiError, unwrapApiResult } from '../models/api-result.model';

export interface AuthSession {
  // Migrado a Cookies HttpOnly: el JWT ya no se guarda en JavaScript ni en sessionStorage;
  // el navegador lo resguarda en una cookie HttpOnly inaccesible para scripts (anti-XSS).
  // token: string | null;
  expiraEnUtc: string | null;
  idUsuario: string;
  codigoUsuario: string;
  nombreCompleto: string;
  correo: string;
  idLocal: number | null;
  nombreLocal: string | null;
  perfiles: string[];
  opciones: string[];
}

interface LoginApiResponse {
  token?: string;
  expiraEnUtc: string;
  idUsuario: string;
  codigoUsuario: string;
  nombreCompleto: string;
  correo: string;
  idLocal: number | null;
  nombreLocal: string | null;
  perfiles: string[];
  opciones: string[];
}

interface PerfilApiResponse {
  idUsuario: string;
  codigoUsuario: string;
  nombreCompleto: string;
  correo: string;
  idLocal: number | null;
  nombreLocal: string | null;
  perfiles: string[];
  opciones: string[];
}

export interface LoginOutcome {
  ok: boolean;
  error?: string;
}

// Migrado a Cookies HttpOnly: ya no usamos esta clave de sessionStorage para guardar la sesión ni el JWT
// const SESSION_STORAGE_KEY = 'jsoft_auth_session_v1';
const REMEMBER_EMAIL_KEY = 'jsoft_remembered_email';
const EXPIRATION_SKEW_MS = 15_000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  // Migrado a Cookies HttpOnly: la sesión se mantiene solo en memoria y se rehidrata desde el backend vía cookie HttpOnly
  // private readonly sessionState = signal<AuthSession | null>(this.restoreSession());
  private readonly sessionState = signal<AuthSession | null>(null);
  private sessionChecked = false;
  private initPromise: Promise<boolean> | null = null;

  readonly session = this.sessionState.asReadonly();

  readonly isAuthenticated = computed(() => {
    const current = this.sessionState();
    if (!current) return false;
    // Si tenemos expiraEnUtc verificamos vigencia; si vino de /perfil al recargar, el servidor ya validó la cookie HttpOnly
    return !current.expiraEnUtc || !this.isExpired(current.expiraEnUtc);
  });

  // Mantengo isApiSession como alias de isAuthenticated para compatibilidad de plantillas y guards
  readonly isApiSession = computed(() => this.isAuthenticated());

  readonly currentUserEmail = computed(() =>
    this.isAuthenticated() ? (this.sessionState()?.correo ?? null) : null,
  );

  readonly currentUserName = computed(() =>
    this.isAuthenticated() ? (this.sessionState()?.nombreCompleto ?? null) : null,
  );

  readonly currentUserCode = computed(() =>
    this.isAuthenticated() ? (this.sessionState()?.codigoUsuario ?? null) : null,
  );

  readonly currentUserRoles = computed<readonly string[]>(() =>
    this.isAuthenticated() ? (this.sessionState()?.perfiles ?? []) : [],
  );

  readonly currentUserOptions = computed<readonly string[]>(() =>
    this.isAuthenticated() ? (this.sessionState()?.opciones ?? []) : [],
  );

  // Leo el correo recordado (solo el correo, nunca contraseñas ni tokens en localStorage)
  getRememberedEmail(): string {
    try {
      return typeof localStorage !== 'undefined'
        ? (localStorage.getItem(REMEMBER_EMAIL_KEY) ?? '')
        : '';
    } catch {
      return '';
    }
  }

  // Consulto GET /api/autenticacion/perfil al recargar o abrir una pestaña nueva para saber si hay Cookie HttpOnly vigente
  async ensureSessionInitialized(): Promise<boolean> {
    if (this.isAuthenticated()) return true;
    if (this.sessionChecked || !this.apiBaseUrl) return false;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.verifySessionWithServer().finally(() => {
      this.sessionChecked = true;
      this.initPromise = null;
    });
    return this.initPromise;
  }

  // Autentico contra la Web API .NET: el backend responde con Set-Cookie HttpOnly (el navegador la guarda automáticamente)
  async login(usuario: string, password: string, rememberEmail = false): Promise<LoginOutcome> {
    const cleanUser = usuario.trim();
    this.persistRememberedEmail(cleanUser, rememberEmail);

    if (!this.apiBaseUrl) {
      return {
        ok: false,
        error: 'No hay URL de servidor configurada en environment.ts.',
      };
    }

    try {
      const raw = await firstValueFrom(
        this.http.post<ApiResult<LoginApiResponse>>(
          `${this.apiBaseUrl}/api/autenticacion/login`,
          { usuario: cleanUser, password },
        ),
      );
      const data = unwrapApiResult(raw);

      if (!data?.idUsuario || this.isExpired(data.expiraEnUtc)) {
        return { ok: false, error: 'El servidor devolvió una sesión inválida o expirada.' };
      }

      const nextSession: AuthSession = {
        expiraEnUtc: data.expiraEnUtc,
        idUsuario: data.idUsuario,
        codigoUsuario: data.codigoUsuario,
        nombreCompleto: data.nombreCompleto,
        correo: data.correo,
        idLocal: data.idLocal ?? null,
        nombreLocal: data.nombreLocal ?? null,
        perfiles: Array.isArray(data.perfiles) ? data.perfiles : [],
        opciones: Array.isArray(data.opciones) ? data.opciones : [],
      };

      this.sessionChecked = true;
      this.saveSession(nextSession);
      return { ok: true };
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 0) {
        return {
          ok: false,
          error:
            'No se pudo conectar con el servidor en Azure. Si estuvo inactivo, espera unos segundos y vuelve a intentarlo.',
        };
      }

      return {
        ok: false,
        error: extractApiError(err, 'No se pudo iniciar sesión. Verifica tus credenciales.'),
      };
    }
  }

  // Revalido la Cookie HttpOnly contra GET /api/autenticacion/perfil (sirve al abrir otra pestaña o recargar con F5)
  async verifySessionWithServer(): Promise<boolean> {
    if (!this.apiBaseUrl) {
      return false;
    }

    const current = this.sessionState();

    try {
      const raw = await firstValueFrom(
        this.http.get<ApiResult<PerfilApiResponse>>(`${this.apiBaseUrl}/api/autenticacion/perfil`),
      );
      const perfil = unwrapApiResult(raw);
      this.saveSession({
        expiraEnUtc: current?.expiraEnUtc ?? null,
        idUsuario: perfil.idUsuario,
        codigoUsuario: perfil.codigoUsuario,
        nombreCompleto: perfil.nombreCompleto,
        correo: perfil.correo,
        idLocal: perfil.idLocal ?? null,
        nombreLocal: perfil.nombreLocal ?? null,
        perfiles: Array.isArray(perfil.perfiles) ? perfil.perfiles : [],
        opciones: Array.isArray(perfil.opciones) ? perfil.opciones : [],
      });
      return true;
    } catch (err) {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        this.clearLocalSession();
        return false;
      }
      return this.isAuthenticated();
    }
  }

  // Cierro sesión pidiendo al backend borrar la Cookie HttpOnly y limpiando el estado en memoria
  async signOut(notifyServer = true): Promise<void> {
    const estabaAutenticado = this.isAuthenticated();
    this.sessionChecked = true;
    this.clearLocalSession();

    if (notifyServer && estabaAutenticado && this.apiBaseUrl) {
      try {
        await firstValueFrom(this.http.post(`${this.apiBaseUrl}/api/autenticacion/logout`, {}));
      } catch {
        // Ignoro errores de red al cerrar sesión porque la sesión en memoria ya fue limpiada
      }
    }
  }

  hasRole(roleName: string): boolean {
    return this.currentUserRoles().some((r) => r.toLowerCase() === roleName.toLowerCase());
  }

  hasOption(optionCode: string): boolean {
    const opts = this.currentUserOptions();
    if (opts.length === 0) return true;
    return opts.some((o) => o.toLowerCase() === optionCode.toLowerCase());
  }

  private isExpired(expiraEnUtc: string | null): boolean {
    if (!expiraEnUtc) return true;
    const expMs = Date.parse(expiraEnUtc);
    if (Number.isNaN(expMs)) return true;
    return Date.now() >= expMs - EXPIRATION_SKEW_MS;
  }

  private saveSession(session: AuthSession): void {
    this.sessionState.set(session);
    // Migrado a Cookies HttpOnly: ya no persistimos la sesión ni el token en sessionStorage
    // try {
    //   if (typeof sessionStorage !== 'undefined') {
    //     sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    //   }
    // } catch {
    //   // Si el navegador restringe sessionStorage, la sesión queda únicamente en memoria
    // }
  }

  private clearLocalSession(): void {
    this.sessionState.set(null);
    // Migrado a Cookies HttpOnly: ya no se usa sessionStorage; la cookie HttpOnly la borra /api/autenticacion/logout
    // try {
    //   if (typeof sessionStorage !== 'undefined') {
    //     sessionStorage.removeItem(SESSION_STORAGE_KEY);
    //   }
    // } catch {
    //   // Ignoro errores de almacenamiento en entornos restringidos
    // }
  }

  // Migrado a Cookies HttpOnly: antes se restauraba el token desde sessionStorage;
  // ahora ensureSessionInitialized() consulta GET /api/autenticacion/perfil usando la Cookie HttpOnly.
  // private restoreSession(): AuthSession | null {
  //   try {
  //     if (typeof sessionStorage === 'undefined') return null;
  //     const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
  //     if (!raw) return null;
  //     const parsed = JSON.parse(raw) as Partial<AuthSession>;
  //     if (!parsed || (parsed.mode !== 'api' && parsed.mode !== 'demo') || !parsed.correo) {
  //       sessionStorage.removeItem(SESSION_STORAGE_KEY);
  //       return null;
  //     }
  //     if (parsed.mode === 'api' && (!parsed.token || this.isExpired(parsed.expiraEnUtc ?? null))) {
  //       sessionStorage.removeItem(SESSION_STORAGE_KEY);
  //       return null;
  //     }
  //     return { ... };
  //   } catch {
  //     return null;
  //   }
  // }

  private persistRememberedEmail(email: string, remember: boolean): void {
    try {
      if (typeof localStorage === 'undefined') return;
      if (remember && email) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
    } catch {
      // Ignoro si localStorage está bloqueado
    }
  }
}
