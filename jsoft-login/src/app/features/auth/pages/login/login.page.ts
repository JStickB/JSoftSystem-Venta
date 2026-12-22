import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ColorSchemePreference } from '../../../../core/models/theme.model';
import { sanitizeInternalReturnUrl } from '../../../../core/security/origin-validator.util';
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
  private readonly route = inject(ActivatedRoute);

  protected readonly emailInput = viewChild<ElementRef<HTMLInputElement>>('emailInput');
  protected readonly passwordInput = viewChild<ElementRef<HTMLInputElement>>('passwordInput');
  protected readonly resetDialog = viewChild<ElementRef<HTMLDialogElement>>('resetDialog');

  // Vista activa de la tarjeta dividida: iniciar sesión o crear cuenta
  protected readonly authMode = signal<'login' | 'register'>('login');
  protected readonly isLiquidTransitioning = signal(false);
  protected readonly formContentHidden = signal(false);
  protected readonly liquidCurtainPath = signal('');

  // Campos de inicio de sesión (nunca precargo contraseñas en código fuente por seguridad)
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly rememberMe = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly isSubmitting = signal(false);
  protected readonly loginError = signal('');

  // Campos de creación de cuenta
  protected readonly registerFullName = signal('');
  protected readonly registerCompany = signal('');
  protected readonly registerEmail = signal('');
  protected readonly registerPassword = signal('');
  protected readonly showRegisterPassword = signal(false);
  protected readonly registerError = signal('');
  protected readonly registerSuccessNotice = signal('');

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
  private liquidRafId: number | undefined;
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

    // Recupero solo el correo recordado (nunca guardo tokens ni contraseñas en localStorage)
    const savedEmail = this.authService.getRememberedEmail();
    if (savedEmail) {
      this.email.set(savedEmail);
      this.rememberMe.set(true);
    }

    if (this.route.snapshot.queryParamMap.get('expired') === '1') {
      this.loginError.set('Tu sesión expiró por seguridad. Vuelve a iniciar sesión.');
    }

    this.destroyRef.onDestroy(() => {
      if (this.announceTimer) clearTimeout(this.announceTimer);
      if (this.liquidRafId !== undefined) cancelAnimationFrame(this.liquidRafId);
    });
  }

  // Con esta función disparo la transición líquida de doble onda senoidal al cambiar entre Login y Crear cuenta
  protected switchAuthMode(target: 'login' | 'register'): void {
    if (this.authMode() === target || this.isLiquidTransitioning()) return;

    this.registerError.set('');
    this.registerSuccessNotice.set('');

    // Si el usuario prefiere movimiento reducido o está en móvil angosto, cambio directo sin barrido horizontal
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isNarrowScreen = typeof window !== 'undefined' && window.innerWidth < 1024;

    if (prefersReduced || isNarrowScreen) {
      this.authMode.set(target);
      this.pageTitle.setTitle(
        target === 'register' ? 'Crear cuenta | JSoft System' : 'Iniciar sesión | JSoft System',
      );
      this.liveAnnouncement.set(
        target === 'register' ? 'Vista cambiada a Crear cuenta' : 'Vista cambiada a Iniciar sesión',
      );
      return;
    }

    // Genero dos fases aleatorias para que cada transición tenga una curva en "S" orgánica distinta
    const phaseA = Math.random() * Math.PI * 2;
    const phaseB = Math.random() * Math.PI * 2;
    const toRegister = target === 'register';
    const durationMs = 860;
    const startTime = performance.now();
    let swapped = false;

    this.isLiquidTransitioning.set(true);
    this.formContentHidden.set(true);

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      const offsets = this.computeRowOffsets(phaseA + t * 2.1, phaseB - t * 1.6, 24);

      if (t >= 0.48 && !swapped) {
        swapped = true;
        this.authMode.set(target);
        this.pageTitle.setTitle(
          target === 'register' ? 'Crear cuenta | JSoft System' : 'Iniciar sesión | JSoft System',
        );
      }

      this.liquidCurtainPath.set(this.buildLiquidCurtainPath(t, toRegister, offsets));

      if (t >= 0.72 && this.formContentHidden()) {
        this.formContentHidden.set(false);
      }

      if (t < 1) {
        this.liquidRafId = requestAnimationFrame(step);
      } else {
        this.liquidRafId = undefined;
        this.isLiquidTransitioning.set(false);
        this.formContentHidden.set(false);
        this.liquidCurtainPath.set('');
        this.liveAnnouncement.set(
          target === 'register' ? 'Vista cambiada a Crear cuenta' : 'Vista cambiada a Iniciar sesión',
        );
      }
    };

    this.liquidRafId = requestAnimationFrame(step);
  }

  // Mezclo dos ondas senoidales (como en la referencia) para que el borde se curve suave como líquido
  private computeRowOffsets(phaseA: number, phaseB: number, rows: number): number[] {
    const result: number[] = [];
    for (let i = 0; i <= rows; i++) {
      const wave = 0.65 * Math.sin(phaseA + i * 0.62) + 0.35 * Math.sin(phaseB + i * 1.45);
      result.push(wave);
    }
    return result;
  }

  // Construyo el path SVG de la cortina líquida según el avance (0..1) y la dirección del barrido
  private buildLiquidCurtainPath(t: number, toRegister: boolean, offsets: number[]): string {
    const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
    const rows = offsets.length - 1;

    let leftBase = 0;
    let rightBase = 100;
    let leftAmp = 0;
    let rightAmp = 0;

    if (toRegister) {
      // El panel azul arranca en la derecha (50..100), barre hacia la izquierda (0..100) y termina en la izquierda (0..50)
      if (t <= 0.5) {
        const p = ease(t / 0.5);
        leftBase = 50 - p * 64;
        rightBase = 100;
        leftAmp = Math.sin(p * Math.PI) * 11 + 2.5;
      } else {
        const p = ease((t - 0.5) / 0.5);
        leftBase = 0;
        rightBase = 114 - p * 64;
        rightAmp = Math.sin(p * Math.PI) * 11 + (1 - p) * 2.5;
      }
    } else {
      // El panel azul arranca en la izquierda (0..50), barre hacia la derecha (0..100) y vuelve a la derecha (50..100)
      if (t <= 0.5) {
        const p = ease(t / 0.5);
        leftBase = 0;
        rightBase = 50 + p * 64;
        rightAmp = Math.sin(p * Math.PI) * 11 + 2.5;
      } else {
        const p = ease((t - 0.5) / 0.5);
        leftBase = -14 + p * 64;
        rightBase = 100;
        leftAmp = Math.sin(p * Math.PI) * 11 + (1 - p) * 2.5;
      }
    }

    const clampX = (x: number) => Math.max(0, Math.min(100, Number(x.toFixed(2))));
    const leftPts: [number, number][] = [];
    const rightPts: [number, number][] = [];

    for (let i = 0; i <= rows; i++) {
      const y = Number(((i / rows) * 100).toFixed(2));
      const lx = clampX(leftBase + offsets[i] * leftAmp);
      const rx = clampX(rightBase + offsets[i] * rightAmp);
      leftPts.push([lx, y]);
      rightPts.push([rx, y]);
    }

    const parts: string[] = [`M ${leftPts[0][0]} ${leftPts[0][1]}`];
    for (let i = 1; i < leftPts.length; i++) {
      parts.push(`L ${leftPts[i][0]} ${leftPts[i][1]}`);
    }
    for (let i = rightPts.length - 1; i >= 0; i--) {
      parts.push(`L ${rightPts[i][0]} ${rightPts[i][1]}`);
    }
    parts.push('Z');
    return parts.join(' ');
  }

  protected selectColorScheme(scheme: ColorSchemePreference): void {
    this.themeService.setColorScheme(scheme);
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected toggleRegisterPasswordVisibility(): void {
    this.showRegisterPassword.update((visible) => !visible);
  }

  // Relleno el formulario con el usuario de evaluación para pruebas en portafolio
  // (Quitar este método y su recuadro en login.page.html al desplegar para clientes reales)
  protected completarCuentaPrueba(): void {
    this.email.set('admin@jsoft.pe');
    this.password.set('jsoft2026');
    this.loginError.set('');

    const controls = [
      this.emailInput()?.nativeElement,
      this.passwordInput()?.nativeElement,
    ].filter((el): el is HTMLInputElement => Boolean(el));

    for (const control of controls) {
      clearControlValidity(control);
    }
    this.liveAnnouncement.set('Credenciales de evaluación completadas.');
  }

  // Valido y proceso la creación de cuenta demo; si todo está bien la dejo lista para entrar
  protected onRegisterSubmit(event: SubmitEvent): void {
    event.preventDefault();
    const fullName = this.registerFullName().trim();
    const company = this.registerCompany().trim();
    const mail = this.registerEmail().trim();
    const pass = this.registerPassword();

    if (fullName.length < 3) {
      this.registerError.set('Ingresa tu nombre completo (mínimo 3 caracteres).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      this.registerError.set('Ingresa un correo corporativo válido.');
      return;
    }
    if (pass.length < 8) {
      this.registerError.set('La contraseña debe tener al menos 8 caracteres.');
      return;
    }

    this.registerError.set('');
    this.email.set(mail);
    this.password.set('');
    this.registerPassword.set('');
    this.registerSuccessNotice.set(
      `Solicitud registrada para ${fullName}${company ? ` (${company})` : ''}. En entorno productivo el administrador habilita tu acceso en Usuarios y perfiles.`,
    );
    this.liveAnnouncement.set(`Solicitud de cuenta registrada para ${fullName}.`);

    // Tras un breve momento, regreso automáticamente al formulario de acceso con el correo precargado
    setTimeout(() => {
      if (this.authMode() === 'register') {
        this.switchAuthMode('login');
      }
    }, 1100);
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

  // Valido los campos al enviar, autentico vía JWT contra la API .NET y redirijo de forma segura
  protected async onSubmit(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.isSubmitting()) return;

    this.loginError.set('');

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
    try {
      const outcome = await this.authService.login(
        this.email(),
        this.password(),
        this.rememberMe(),
      );

      if (!outcome.ok) {
        this.loginError.set(outcome.error || 'No se pudo iniciar sesión.');
        this.liveAnnouncement.set(this.loginError());
        return;
      }

      // Limpio la contraseña de la memoria del componente inmediatamente después de autenticar
      this.password.set('');
      this.showPassword.set(false);
      this.liveAnnouncement.set(`Sesión iniciada como ${this.email().trim()}`);

      const safeReturnUrl = sanitizeInternalReturnUrl(
        this.route.snapshot.queryParamMap.get('returnUrl'),
      );
      await this.router.navigateByUrl(safeReturnUrl);
    } finally {
      this.isSubmitting.set(false);
    }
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
