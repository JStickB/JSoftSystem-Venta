import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ColorSchemePreference, ThemeId } from '../../themes/theme.models';
import { ThemeService } from '../../themes/theme.service';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-login-page',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class LoginPage {
  protected readonly themeService = inject(ThemeService);
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pageTitle = inject(Title);

  protected readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  protected readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');
  protected readonly resetDialog = viewChild<ElementRef<HTMLDialogElement>>('resetDialog');

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly rememberMe = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly signedInUser = signal<string | null>(null);
  protected readonly liveAnnouncement = signal('');
  protected readonly resetNotice = signal<string | null>(null);
  protected readonly resetEmail = signal('');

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

  protected toggleQuickScheme(): void {
    this.themeService.toggleOppositeColorScheme();
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected onControlInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const state = this.dirtyControls.get(input) ?? { hasInteracted: false, hasBlurred: false };
    state.hasInteracted = true;
    this.dirtyControls.set(input, state);

    if (state.hasBlurred || input.classList.contains('user-invalid-fallback')) {
      this.syncFieldValidity(input, false);
    }
  }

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
      this.signedInUser.set(this.email().trim());
      this.liveAnnouncement.set(`Sesión iniciada como ${this.email().trim()}`);
    }, 350);
  }

  protected signOutDemo(): void {
    this.signedInUser.set(null);
    this.password.set('');
    this.showPassword.set(false);

    const controls = [
      this.emailInput()?.nativeElement,
      this.passwordInput()?.nativeElement,
    ].filter((el): el is HTMLInputElement => Boolean(el));

    for (const control of controls) {
      this.dirtyControls.delete(control);
      this.announcedErrors.delete(control);
      control.classList.remove('user-invalid-fallback', 'user-valid-fallback');
      control.setAttribute('aria-invalid', 'false');
      this.linkErrorDescription(control, false);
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
    const isValid = input.validity.valid;
    input.classList.toggle('user-invalid-fallback', !isValid);
    input.classList.toggle('user-valid-fallback', isValid);
    input.setAttribute('aria-invalid', isValid ? 'false' : 'true');
    this.linkErrorDescription(input, !isValid);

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

  private linkErrorDescription(input: HTMLInputElement, showError: boolean): void {
    const errorId = input.dataset['error'];
    if (!errorId) return;
    const ids = (input.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (showError) ids.push(errorId);
    if (ids.length > 0) {
      input.setAttribute('aria-describedby', ids.join(' '));
    } else {
      input.removeAttribute('aria-describedby');
    }
  }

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
