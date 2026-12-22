import { Component, inject, input } from '@angular/core';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-scheme-toggle',
  templateUrl: './scheme-toggle.component.html',
})
export class SchemeToggleComponent {
  protected readonly themeService = inject(ThemeService);

  readonly compactOnMobile = input(false);
  readonly darkActionLabel = input('Modo claro');
  readonly lightActionLabel = input('Modo oscuro');
}
