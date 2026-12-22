import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { ColorSchemePreference, ResolvedColorScheme } from '../models/theme.model';

const COLOR_SCHEME_STORAGE_KEY = 'color-scheme';

// Gestiono el modo de color (Claro / Oscuro / Sistema) sobre el diseño único Aurora Cobalto
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly win = this.doc.defaultView;

  readonly colorSchemePreference = signal<ColorSchemePreference>(this.readStoredColorScheme());
  readonly systemColorScheme = signal<ResolvedColorScheme>(this.readSystemColorScheme());

  readonly resolvedColorScheme = computed<ResolvedColorScheme>(() => {
    const pref = this.colorSchemePreference();
    return pref === 'system' ? this.systemColorScheme() : pref;
  });

  constructor() {
    this.doc.documentElement.dataset['theme'] = 'aurora-cobalt';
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
        }
      };
      this.win.addEventListener('storage', onStorage);

      this.destroyRef.onDestroy(() => {
        mediaQuery.removeEventListener('change', onMediaChange);
        this.win?.removeEventListener('storage', onStorage);
      });
    }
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

  private parseColorScheme(raw: string | null): ColorSchemePreference {
    return raw === 'light' || raw === 'dark' ? raw : 'system';
  }
}
