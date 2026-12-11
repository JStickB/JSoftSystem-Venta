import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import {
  ColorSchemePreference,
  LOGIN_THEMES,
  LoginTheme,
  ResolvedColorScheme,
  ThemeId,
} from '../models/theme.model';

const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';
const THEME_STORAGE_KEY = 'jsoft-theme-id';
const DEFAULT_THEME_ID: ThemeId = 'aurora-cobalt';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly win = this.doc.defaultView;

  readonly themes = LOGIN_THEMES;
  readonly activeThemeId = signal<ThemeId>(this.readStoredThemeId());
  readonly colorSchemePreference = signal<ColorSchemePreference>(this.readStoredColorScheme());
  readonly systemColorScheme = signal<ResolvedColorScheme>(this.readSystemColorScheme());

  readonly activeTheme = computed<LoginTheme>(
    () => this.themes.find((t) => t.id === this.activeThemeId()) ?? this.themes[0],
  );

  readonly resolvedColorScheme = computed<ResolvedColorScheme>(() => {
    const pref = this.colorSchemePreference();
    return pref === 'system' ? this.systemColorScheme() : pref;
  });

  constructor() {
    this.applyThemeAttribute(this.activeThemeId());
    this.applyColorSchemeMeta(this.colorSchemePreference());

    // Sincronizo cambios del tema del sistema y de otras pestañas
    if (this.win) {
      const mediaQuery = this.win.matchMedia('(prefers-color-scheme: dark)');
      const onMediaChange = (event: MediaQueryListEvent) => {
        this.systemColorScheme.set(event.matches ? 'dark' : 'light');
      };
      mediaQuery.addEventListener('change', onMediaChange);

      const onStorage = (event: StorageEvent) => {
        if (event.key === COLOR_SCHEME_STORAGE_KEY) {
          const next = this.parseColorScheme(event.newValue);
          this.colorSchemePreference.set(next);
          this.applyColorSchemeMeta(next);
        } else if (event.key === THEME_STORAGE_KEY) {
          const nextTheme = this.parseThemeId(event.newValue);
          this.activeThemeId.set(nextTheme);
          this.applyThemeAttribute(nextTheme);
        }
      };
      this.win.addEventListener('storage', onStorage);

      this.destroyRef.onDestroy(() => {
        mediaQuery.removeEventListener('change', onMediaChange);
        this.win?.removeEventListener('storage', onStorage);
      });
    }
  }

  setTheme(_themeId: ThemeId): void {
    // Dejo bloqueado el diseño en Aurora Cobalto; si reactivo varios temas, descomento estas líneas:
    // this.activeThemeId.set(_themeId);
    // this.applyThemeAttribute(_themeId);
    this.activeThemeId.set(DEFAULT_THEME_ID);
    this.applyThemeAttribute(DEFAULT_THEME_ID);
    /*
    try {
      this.win?.localStorage.setItem(THEME_STORAGE_KEY, _themeId);
    } catch {
      // Ignoro errores de storage si el navegador bloquea el acceso
    }
    */
  }

  setColorScheme(preference: ColorSchemePreference): void {
    this.colorSchemePreference.set(preference);
    this.applyColorSchemeMeta(preference);
    try {
      if (preference === 'system') {
        this.win?.localStorage.removeItem(COLOR_SCHEME_STORAGE_KEY);
      } else {
        this.win?.localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, preference);
      }
    } catch {
      // Ignoro fallos de localStorage en contextos restringidos
    }
  }

  // Cambio al modo opuesto y vuelvo a 'system' si coincide con el del sistema operativo
  toggleOppositeColorScheme(): void {
    const target: ResolvedColorScheme = this.resolvedColorScheme() === 'dark' ? 'light' : 'dark';
    const nextPref: ColorSchemePreference =
      target === this.systemColorScheme() ? 'system' : target;
    this.setColorScheme(nextPref);
  }

  private applyThemeAttribute(themeId: ThemeId): void {
    this.doc.documentElement.dataset['theme'] = themeId;
  }

  // Actualizo la meta color-scheme para que los controles nativos acompañen el tema
  private applyColorSchemeMeta(preference: ColorSchemePreference): void {
    const content = preference === 'system' ? 'light dark' : preference;
    let meta = this.doc.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (!meta) {
      meta = this.doc.createElement('meta');
      meta.name = 'color-scheme';
      this.doc.head.appendChild(meta);
    }
    meta.content = content;
  }

  private readSystemColorScheme(): ResolvedColorScheme {
    return this.win?.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private readStoredColorScheme(): ColorSchemePreference {
    try {
      return this.parseColorScheme(this.win?.localStorage.getItem(COLOR_SCHEME_STORAGE_KEY) ?? null);
    } catch {
      return 'system';
    }
  }

  private readStoredThemeId(): ThemeId {
    return DEFAULT_THEME_ID;
    /* Descomento esto si vuelvo a guardar el tema elegido en localStorage:
    try {
      return this.parseThemeId(this.win?.localStorage.getItem(THEME_STORAGE_KEY) ?? null);
    } catch {
      return DEFAULT_THEME_ID;
    }
    */
  }

  private parseColorScheme(raw: string | null): ColorSchemePreference {
    return raw === 'light' || raw === 'dark' ? raw : 'system';
  }

  private parseThemeId(raw: string | null): ThemeId {
    return LOGIN_THEMES.some((t) => t.id === raw) ? (raw as ThemeId) : DEFAULT_THEME_ID;
  }
}
