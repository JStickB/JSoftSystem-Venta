import { Component, inject, input } from '@angular/core';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-scheme-toggle',
  template: `
    <button
      type="button"
      (click)="themeService.toggleOppositeColorScheme()"
      [attr.aria-pressed]="themeService.resolvedColorScheme() === 'dark'"
      [attr.aria-label]="themeService.resolvedColorScheme() === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
      [attr.title]="themeService.resolvedColorScheme() === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
      class="touch-target h-10 inline-flex items-center justify-center gap-2 rounded-full border border-border-strong bg-surface px-2.5 sm:px-3.5 text-xs sm:text-sm font-medium text-ink shadow-xs hover:bg-surface-muted transition-colors cursor-pointer"
    >
      @if (themeService.resolvedColorScheme() === 'dark') {
        <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
        <span [class.hidden]="compactOnMobile()" [class.sm:inline]="compactOnMobile()">
          {{ darkActionLabel() }}
        </span>
      } @else {
        <svg class="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
        <span [class.hidden]="compactOnMobile()" [class.sm:inline]="compactOnMobile()">
          {{ lightActionLabel() }}
        </span>
      }
    </button>
  `,
})
export class SchemeToggleComponent {
  protected readonly themeService = inject(ThemeService);

  readonly compactOnMobile = input(false);
  readonly darkActionLabel = input('Modo claro');
  readonly lightActionLabel = input('Modo oscuro');
}
