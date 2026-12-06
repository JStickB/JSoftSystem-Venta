import { DOCUMENT } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ColorSchemePreference, LOGIN_THEMES, ThemeId } from '../../themes/theme.models';
import { ThemeService } from '../../themes/theme.service';

interface ModuleRow {
  id: string;
  module: string;
  category: string;
  owner: string;
  latencyMs: number;
  status: 'Activo' | 'Revisión' | 'Mantenimiento';
  statusIcon: string;
}

const COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-template-showcase',
  styleUrl: './template-showcase.css',
  templateUrl: './template-showcase.html',
})
export class TemplateShowcasePage {
  protected readonly themeService = inject(ThemeService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pageTitle = inject(Title);

  readonly themeId = input<string>();

  protected readonly modulesTable = viewChild<ElementRef<HTMLTableElement>>('modulesTable');
  protected readonly modulesBody = viewChild<ElementRef<HTMLTableSectionElement>>('modulesBody');
  protected readonly previewDialog = viewChild<ElementRef<HTMLDialogElement>>('previewDialog');
  protected readonly navMenu = viewChild<ElementRef<HTMLUListElement>>('navMenu');

  protected readonly supportsNativeSwitch =
    typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype;

  protected readonly isWideNav = signal(this.readIsWideNav());

  // Form controls state
  protected readonly projectName = signal('Portal Administrativo JSoft');
  protected readonly contactEmail = signal('arquitectura@jsoft.com');
  protected readonly environment = signal<'production' | 'staging' | 'sandbox'>('production');
  protected readonly projectNotes = signal(
    'Plantilla de controles accesibles sincronizada con las paletas de Tailwind.',
  );
  protected readonly formSavedNotice = signal<string | null>(null);

  // Checkboxes (with indeterminate parent)
  protected readonly permRead = signal(true);
  protected readonly permWrite = signal(true);
  protected readonly permDeploy = signal(false);
  protected readonly auditEnabled = signal(true);

  protected readonly permissionsSummary = computed<'all' | 'none' | 'mixed'>(() => {
    const count = [this.permRead(), this.permWrite(), this.permDeploy()].filter(Boolean).length;
    if (count === 0) return 'none';
    if (count === 3) return 'all';
    return 'mixed';
  });

  // Radio group & switches & range
  protected readonly deployPriority = signal<'low' | 'standard' | 'critical'>('standard');
  protected readonly switchRealtime = signal(true);
  protected readonly switchTwoFactor = signal(true);
  protected readonly switchBackup = signal(false);
  protected readonly throughputLimit = signal(65);

  // Table search & status announcements
  protected readonly tableQuery = signal('');
  protected readonly sortStatusAnnouncement = signal('');

  protected readonly schemeOptions: readonly {
    value: ColorSchemePreference;
    label: string;
  }[] = [
    { value: 'system', label: 'Sistema' },
    { value: 'light', label: 'Claro' },
    { value: 'dark', label: 'Oscuro' },
  ];

  protected readonly tableRows: readonly ModuleRow[] = [
    {
      id: 'auth',
      module: 'Auth Gateway',
      category: 'Seguridad',
      owner: 'Elena Vargas',
      latencyMs: 24,
      status: 'Activo',
      statusIcon: '●',
    },
    {
      id: 'ui',
      module: 'Tailwind Engine',
      category: 'Diseño UI',
      owner: 'Mateo Solís',
      latencyMs: 12,
      status: 'Activo',
      statusIcon: '●',
    },
    {
      id: 'audit',
      module: 'Audit Stream',
      category: 'Observabilidad',
      owner: 'Sofía Méndez',
      latencyMs: 118,
      status: 'Revisión',
      statusIcon: '◐',
    },
    {
      id: 'billing',
      module: 'Billing Core',
      category: 'Finanzas',
      owner: 'Lucas Paredes',
      latencyMs: 49,
      status: 'Activo',
      statusIcon: '●',
    },
    {
      id: 'cache',
      module: 'Edge Cache',
      category: 'Infraestructura',
      owner: 'Camila Rojas',
      latencyMs: 8,
      status: 'Activo',
      statusIcon: '●',
    },
    {
      id: 'notify',
      module: 'Notify Worker',
      category: 'Mensajería',
      owner: 'Diego Navarro',
      latencyMs: 185,
      status: 'Mantenimiento',
      statusIcon: '▲',
    },
  ];

  protected readonly visibleRowsCount = computed(() => {
    const q = this.tableQuery().trim().toLowerCase();
    if (!q) return this.tableRows.length;
    return this.tableRows.filter(
      (r) =>
        r.module.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q),
    ).length;
  });

  constructor() {
    effect(() => {
      const requested = this.themeId();
      const matched = LOGIN_THEMES.find((t) => t.id === requested);
      const targetId: ThemeId = matched ? matched.id : 'aurora-cobalt';
      this.themeService.setTheme(targetId);
      const themeName = matched?.name ?? 'Aurora Cobalto';
      this.pageTitle.setTitle(`Plantilla ${themeName} | JSoft System`);
    });

    const win = this.doc.defaultView;
    if (win) {
      const mq = win.matchMedia('(min-width: 1024px)');
      const onChange = (event: MediaQueryListEvent) => {
        this.isWideNav.set(event.matches);
      };
      mq.addEventListener('change', onChange);
      this.destroyRef.onDestroy(() => mq.removeEventListener('change', onChange));
    }
  }

  protected selectColorScheme(scheme: ColorSchemePreference): void {
    this.themeService.setColorScheme(scheme);
  }

  protected toggleQuickScheme(): void {
    this.themeService.toggleOppositeColorScheme();
  }

  protected closeMobilePopover(): void {
    const menuEl = this.navMenu()?.nativeElement as
      | (HTMLUListElement & { hidePopover?: () => void })
      | undefined;
    if (menuEl && !this.isWideNav() && typeof menuEl.hidePopover === 'function') {
      try {
        menuEl.hidePopover();
      } catch {
        // Ignore if popover is already closed
      }
    }
  }

  protected toggleAllPermissions(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.permRead.set(checked);
    this.permWrite.set(checked);
    this.permDeploy.set(checked);
  }

  protected onTemplateEmailBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.syncInputValidity(input);
  }

  protected onTemplateEmailInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.classList.contains('user-invalid-fallback') || input.classList.contains('user-valid-fallback')) {
      this.syncInputValidity(input);
    }
  }

  protected saveTemplateForm(event: SubmitEvent): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const emailEl = form.querySelector<HTMLInputElement>('#tpl-email');
    if (emailEl && !this.syncInputValidity(emailEl)) {
      emailEl.focus();
      return;
    }

    this.formSavedNotice.set(
      `Configuración guardada en "${this.projectName()}" (${this.environment()}) usando la plantilla ${this.themeService.activeTheme().name}.`,
    );
  }

  protected sortByColumn(event: Event): void {
    const button = event.currentTarget as HTMLButtonElement;
    const th = button.closest('th');
    const table = this.modulesTable()?.nativeElement;
    const tbody = this.modulesBody()?.nativeElement;
    if (!th || !table || !tbody) return;

    const nextDirection = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const header of Array.from(table.tHead?.rows[0]?.cells ?? [])) {
      header.removeAttribute('aria-sort');
    }
    th.setAttribute('aria-sort', nextDirection);

    const colIndex = th.cellIndex;
    const dataType = th.dataset['type'] ?? 'text';
    const factor = nextDirection === 'ascending' ? 1 : -1;

    const rows = Array.from(tbody.rows);
    const getCellValue = (row: HTMLTableRowElement) => {
      const cell = row.cells[colIndex];
      return cell?.dataset['value'] ?? cell?.textContent?.trim() ?? '';
    };

    rows.sort((a, b) => {
      const valA = getCellValue(a);
      const valB = getCellValue(b);
      if (dataType === 'number') {
        return factor * (Number(valA) - Number(valB));
      }
      return factor * COLLATOR.compare(valA, valB);
    });

    const moveRow = (row: HTMLTableRowElement) => {
      const containerWithMove = tbody as HTMLTableSectionElement & {
        moveBefore?: (node: Node, child: Node | null) => void;
      };
      if (typeof containerWithMove.moveBefore === 'function') {
        containerWithMove.moveBefore(row, null);
      } else {
        tbody.appendChild(row);
      }
    };

    for (const row of rows) {
      moveRow(row);
    }

    const colLabel = button.textContent?.replace(/[↑↓]/g, '').trim() ?? 'Columna';
    const dirLabel = nextDirection === 'ascending' ? 'ascendente' : 'descendente';
    this.sortStatusAnnouncement.set(
      `Tabla ordenada por ${colLabel} en orden ${dirLabel}, ${rows.length} filas.`,
    );
  }

  protected matchesFilter(row: ModuleRow): boolean {
    const q = this.tableQuery().trim().toLowerCase();
    if (!q) return true;
    return (
      row.module.toLowerCase().includes(q) ||
      row.category.toLowerCase().includes(q) ||
      row.owner.toLowerCase().includes(q) ||
      row.status.toLowerCase().includes(q)
    );
  }

  protected openPreviewDialog(): void {
    this.previewDialog()?.nativeElement.showModal();
  }

  protected closePreviewDialog(): void {
    this.previewDialog()?.nativeElement.close();
  }

  protected onDialogBackdropClick(event: MouseEvent): void {
    const dialog = this.previewDialog()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }

  private syncInputValidity(input: HTMLInputElement): boolean {
    const valid = input.validity.valid;
    input.classList.toggle('user-invalid-fallback', !valid);
    input.classList.toggle('user-valid-fallback', valid);
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');

    const errorId = input.dataset['error'];
    if (errorId) {
      const ids = (input.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (!valid) ids.push(errorId);
      if (ids.length > 0) input.setAttribute('aria-describedby', ids.join(' '));
      else input.removeAttribute('aria-describedby');
    }

    return valid;
  }

  private readIsWideNav(): boolean {
    return this.doc.defaultView?.matchMedia('(min-width: 1024px)').matches ?? true;
  }
}
