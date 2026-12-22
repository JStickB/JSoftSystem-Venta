import { Component, computed, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { SchemeToggleComponent } from '../../../shared/components/scheme-toggle/scheme-toggle.component';
import { AppContextService } from '../../services/app-context.service';

// Encabezado superior del ERP: título de sección, botón de menú, alertas, tema y perfil de usuario
@Component({
  selector: 'app-header',
  imports: [SchemeToggleComponent],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  protected readonly appContext = inject(AppContextService);
  private readonly router = inject(Router);

  readonly titulo = input.required<string>();
  readonly subtitulo = input.required<string>();
  readonly mobileNavOpen = input.required<boolean>();
  readonly desktopSidebarOpen = input.required<boolean>();
  readonly operatorName = input.required<string>();
  readonly operatorEmail = input.required<string>();
  readonly operatorInitials = input.required<string>();

  readonly abrirMenuMovil = output<void>();
  readonly alternarSidebarEscritorio = output<void>();
  readonly abrirPerfil = output<void>();
  readonly cerrarSesion = output<void>();

  private readonly profilePopoverRef = viewChild<ElementRef<HTMLElement>>('profilePopover');
  private readonly alertsPopoverRef = viewChild<ElementRef<HTMLElement>>('alertsPopover');

  protected readonly totalAlertas = computed(
    () => this.appContext.lowStockAlerts().length + this.appContext.overdueAlerts().length,
  );

  // Cierro el popover de perfil y solicito al layout abrir el diálogo completo del operador
  protected solicitarPerfil(): void {
    this.ocultarPopover(this.profilePopoverRef()?.nativeElement);
    this.abrirPerfil.emit();
  }

  // Navego a un módulo desde los popovers de alertas o perfil cerrándolos primero
  protected navegarDesdePopover(route: string): void {
    this.ocultarPopover(this.alertsPopoverRef()?.nativeElement);
    this.ocultarPopover(this.profilePopoverRef()?.nativeElement);
    void this.router.navigateByUrl(route);
  }

  // Cierro el popover y emito el evento de cierre de sesión
  protected solicitarCierreSesion(): void {
    this.ocultarPopover(this.profilePopoverRef()?.nativeElement);
    this.cerrarSesion.emit();
  }

  private ocultarPopover(el?: HTMLElement): void {
    if (el && 'hidePopover' in el) {
      try {
        el.hidePopover();
      } catch {
        // Ignoro si el popover ya estaba cerrado
      }
    }
  }
}
