import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ColorSchemePreference, ThemeId } from '../../../../core/models/theme.model';
import { ThemeService } from '../../../../core/services/theme.service';
import { SchemeToggleComponent } from '../../../../shared/components/scheme-toggle/scheme-toggle.component';
import { clearControlValidity, syncControlValidity } from '../../../../shared/utils/form-validation.util';

@Component({
  imports: [FormsModule, RouterLink, SchemeToggleComponent],
  selector: 'app-login-page',
  styleUrl: './login.page.css',
  templateUrl: './login.page.html',
})
export class LoginPage {
  protected readonly themeService = inject(ThemeService);
  protected readonly authService = inject(AuthService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pageTitle = inject(Title);
  private readonly router = inject(Router);

  protected readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  protected readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');
  protected readonly resetDialog = viewChild<ElementRef<HTMLDialogElement>>('resetDialog');

  protected readonly email = signal('admin@jsoft.pe');
  protected readonly password = signal('jsoft2026');
  protected readonly rememberMe = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly liveAnnouncement = signal('');
  protected readonly resetNotice = signal<string | null>(null);
  protected readonly resetEmail = signal('');

  // Registro por campo si el usuario ya interactuó para no mostrar errores antes de tiempo
  private readonly dirtyControls = new WeakMap<
    HTMLInputElement,
    { hasInteracted: boolean; hasBlurred: boolean }
  >();
  private readonly announcedErrors = new WeakSet<HTMLInputElement>();
  private announceTimer: ReturnType<typeof setTimeout> | undefined;
  private submitTimer: ReturnType<typeof setTimeout> | undefined;
  private announcedControl: HTMLInputElement | null = null;

  protected readonly schemeOptions: readonly {
    value: ColorSchemePreference;
    label: string;
  }[] = [
    { value: 'system', label: 'Sistema' },
    { value: 'light', label: 'Claro' },
    { value: 'dark', label: 'Oscuro' },
  ];

  constructor() {
    this.pageTitle.setTitle('Iniciar sesión | JSoft System');
    this.destroyRef.onDestroy(() => {
      if (this.announceTimer) clearTimeout(this.announceTimer);
      if (this.submitTimer) clearTimeout(this.submitTimer);
    });
  }

  protected selectTheme(themeId: ThemeId): void {
    this.themeService.setTheme(themeId);
  }

  protected selectColorScheme(scheme: ColorSchemePreference): void {
    this.themeService.setColorScheme(scheme);
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  // Solo revalido mientras escribe si el campo ya perdió el foco o ya tenía error
  protected onControlInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const state = this.dirtyControls.get(input) ?? { hasInteracted: false, hasBlurred: false };
    state.hasInteracted = true;
    this.dirtyControls.set(input, state);

    if (state.hasBlurred || input.classList.contains('user-invalid-fallback')) {
      this.syncFieldValidity(input, false);
    }
  }

  // Valido al salir del campo únicamente si hubo interacción previa
  protected onControlBlur(event: Event): void {
    const input = event.target as HTMLInputElement;
    const state = this.dirtyControls.get(input) ?? { hasInteracted: false, hasBlurred: false };
    state.hasBlurred = true;
    if (input.value.length > 0) {
      state.hasInteracted = true;
    }
    this.dirtyControls.set(input, state);

    if (state.hasInteracted) {
      this.syncFieldValidity(input, true);
    }
  }

  // Valido todos los campos al enviar, enfoco el primero inválido y simulo el acceso
  protected onSubmit(event: SubmitEvent): void {
    event.preventDefault();
    if (this.isSubmitting()) return;

    const controls = [
      this.emailInput()?.nativeElement,
      this.passwordInput()?.nativeElement,
    ].filter((el): el is HTMLInputElement => Boolean(el));

    let firstInvalid: HTMLInputElement | null = null;
    for (const control of controls) {
      this.dirtyControls.set(control, { hasInteracted: true, hasBlurred: true });
      const valid = this.syncFieldValidity(control, false);
      if (!valid && !firstInvalid) {
        firstInvalid = control;
      }
    }

    if (firstInvalid) {
      this.announcedErrors.add(firstInvalid);
      firstInvalid.focus();
      return;
    }

    this.isSubmitting.set(true);
    this.submitTimer = setTimeout(() => {
      this.isSubmitting.set(false);
      this.authService.signInDemo(this.email());
      this.liveAnnouncement.set(`Sesión iniciada como ${this.email().trim()}`);
      void this.router.navigateByUrl('/dashboard');
    }, 250);
  }

  // Reseteo la sesión demo y limpio los estados de validación de los inputs
  protected signOutDemo(): void {
    this.authService.signOut();
    this.password.set('');
    this.showPassword.set(false);

    const controls = [
      this.emailInput()?.nativeElement,
      this.passwordInput()?.nativeElement,
    ].filter((el): el is HTMLInputElement => Boolean(el));

    for (const control of controls) {
      this.dirtyControls.delete(control);
      this.announcedErrors.delete(control);
      clearControlValidity(control);
    }
  }

  protected openResetDialog(event: Event): void {
    event.preventDefault();
    this.resetEmail.set(this.email().trim());
    this.resetNotice.set(null);
    this.resetDialog()?.nativeElement.showModal();
  }

  protected closeResetDialog(): void {
    this.resetDialog()?.nativeElement.close();
  }

  // Cierro el modal si hago clic directamente sobre el fondo
  protected onResetBackdropClick(event: MouseEvent): void {
    const dialog = this.resetDialog()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }

  protected submitResetRequest(event: SubmitEvent): void {
    event.preventDefault();
    const address = this.resetEmail().trim();
    if (!address) return;
    this.resetNotice.set(
      `Si ${address} está registrado, recibirás instrucciones de recuperación en tu bandeja.`,
    );
  }

  private syncFieldValidity(input: HTMLInputElement, announceOnError: boolean): boolean {
    const isValid = syncControlValidity(input);

    if (!isValid) {
      if (announceOnError && !this.announcedErrors.has(input)) {
        this.scheduleErrorAnnouncement(input);
        this.announcedErrors.add(input);
      }
    } else {
      this.announcedErrors.delete(input);
      if (this.announcedControl === input) {
        if (this.announceTimer) clearTimeout(this.announceTimer);
        this.liveAnnouncement.set('');
      }
    }

    return isValid;
  }

  // Uso un pequeño retraso para que el lector de pantalla anuncie el error sin cortarse
  private scheduleErrorAnnouncement(input: HTMLInputElement): void {
    const errorId = input.dataset['error'];
    if (!errorId) return;
    const errorEl = this.doc.getElementById(errorId);
    if (!errorEl) return;

    const labelText = input.labels?.[0]?.textContent?.replace(/\*/g, '').trim() ?? '';
    const errorText = errorEl.textContent?.replace(/\s+/g, ' ').trim() ?? '';

    if (this.announceTimer) clearTimeout(this.announceTimer);
    this.liveAnnouncement.set('');
    this.announcedControl = input;

    this.announceTimer = setTimeout(() => {
      this.liveAnnouncement.set(labelText ? `${labelText}: ${errorText}` : errorText);
    }, 500);
  }
}
