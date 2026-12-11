import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { LOGIN_THEMES } from './core/models/theme.model';
import { SalesDataService } from './features/dashboard/services/sales-data.service';

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    if (!window.matchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
          matches: false,
          media: query,
          onchange: null,
          addListener: () => {},
          removeListener: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
          dispatchEvent: () => false,
        }),
      });
    }

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes, withComponentInputBinding())],
    }).compileComponents();
  });

  it('should create the app and render final Aurora Cobalto login without theme selector', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    // Verifico que el login arranque en Aurora Cobalto y sin selector de temas
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Iniciar sesión');
    expect(document.documentElement.dataset['theme']).toBe('aurora-cobalt');
    expect(compiled.querySelectorAll('input[name="login-theme"]').length).toBe(0);
  });

  it('should switch color scheme mode on login while keeping Aurora Cobalto locked', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const darkRadio = compiled.querySelector('#scheme-dark') as HTMLInputElement;
    darkRadio.click();
    fixture.detectChanges();
    expect(document.documentElement.dataset['theme']).toBe('aurora-cobalt');
    const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;
    expect(meta?.content).toBe('dark');
  });

  it('should keep Aurora Cobalto locked when visiting template route and render controls + sortable table', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/plantilla/aurora-cobalt');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(document.documentElement.dataset['theme']).toBe('aurora-cobalt');
    expect(compiled.querySelector('h1')?.textContent).toContain('Plantilla Aurora Cobalto');
    expect(compiled.querySelector('select#tpl-env')).toBeTruthy();
    expect(compiled.querySelector('input[type="range"]#tpl-range')).toBeTruthy();
    expect(compiled.querySelector('table.template-table')).toBeTruthy();

    const latencyBtn = compiled.querySelectorAll('table.template-table thead th button')[3] as HTMLButtonElement;
    latencyBtn.click();
    fixture.detectChanges();
    const firstRowLatency = compiled
      .querySelector('table.template-table tbody tr td[data-value]')
      ?.getAttribute('data-value');
    expect(firstRowLatency).toBe('8');
  });

  it('should toggle password visibility on login with aria-pressed', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const passwordInput = compiled.querySelector('#password') as HTMLInputElement;
    const showPasswordBtn = compiled.querySelector(
      'button[aria-describedby="toggle-password-warning"]',
    ) as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    showPasswordBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
    expect(showPasswordBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('should navigate from login to sales dashboard on submit and render schema metrics', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const submitBtn = compiled.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitBtn).toBeTruthy();

    submitBtn.click();
    await new Promise((resolve) => setTimeout(resolve, 350));
    fixture.detectChanges();
    await fixture.whenStable();

    // Aquí verifico que el login redirija bien al dashboard tras enviar el formulario
    expect(router.url).toBe('/dashboard');
    expect(compiled.querySelector('h1')?.textContent).toContain('Panel de Control Comercial');
    expect(compiled.querySelector('table.sales-table')).toBeTruthy();

    // Reviso que el sidebar tenga 5 grupos (11 botones) y el header sus popovers sin selects
    const sidebarGroupHeaders = compiled.querySelectorAll('#dashboard-sidebar nav p');
    const sidebarNavButtons = compiled.querySelectorAll('#dashboard-sidebar nav button');
    expect(sidebarGroupHeaders.length).toBe(5);
    expect(sidebarNavButtons.length).toBe(11);
    expect(compiled.querySelector('header button[popovertarget="user-profile-panel"]')).toBeTruthy();
    expect(compiled.querySelector('header button[popovertarget="header-alerts-panel"]')).toBeTruthy();
    expect(compiled.querySelector('header select')).toBeNull();

    const toggleBtn = compiled.querySelector('header button[aria-controls="dashboard-sidebar"]:not(.lg\\:hidden)') as HTMLButtonElement;
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    toggleBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.dashboard-shell')?.classList.contains('sidebar-hidden')).toBe(true);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('should open /dashboard/nueva-venta, validate empty cart, and register a credit sale updating stock, kardex and installments', async () => {
    const router = TestBed.inject(Router);
    const salesData = TestBed.inject(SalesDataService);
    const fixture = TestBed.createComponent(AppComponent);

    const initialReceipts = salesData.receipts().length;
    const initialKardex = salesData.kardex().length;
    const initialInstallments = salesData.installments().length;
    const initialLaptopStock =
      salesData.products().find((p) => p.idProducto === 'prod-001')?.stockActual ?? 0;

    await router.navigateByUrl('/dashboard/nueva-venta');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h2#new-sale-heading')?.textContent).toContain(
      'Registrar nueva venta',
    );

    // Intento enviar el carrito vacío para confirmar que aparece la alerta de validación
    const submitBtn = compiled.querySelector('form button[type="submit"]') as HTMLButtonElement;
    submitBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain(
      'Agrega al menos un producto',
    );

    // Agrego el primer producto disponible de la sucursal (prod-001 Laptop)
    const addButtons = Array.from(compiled.querySelectorAll('article button')).filter((b) =>
      b.textContent?.includes('Agregar'),
    ) as HTMLButtonElement[];
    expect(addButtons.length).toBeGreaterThan(0);
    addButtons[0].click();
    fixture.detectChanges();

    // Cambio a venta al crédito (CRE) y registro la venta
    const creditRadio = compiled.querySelector('#term-cre') as HTMLInputElement;
    creditRadio.click();
    fixture.detectChanges();

    submitBtn.click();
    fixture.detectChanges();

    // Reviso que se actualicen comprobantes, stock, kardex, cuotas y el aviso de éxito
    expect(salesData.receipts().length).toBe(initialReceipts + 1);
    expect(salesData.kardex().length).toBe(initialKardex + 1);
    expect(salesData.installments().length).toBe(initialInstallments + 2);
    const updatedLaptopStock =
      salesData.products().find((p) => p.idProducto === 'prod-001')?.stockActual ?? 0;
    expect(updatedLaptopStock).toBe(initialLaptopStock - 1);
    expect(compiled.querySelector('section[role="status"]')?.textContent).toContain(
      'Venta registrada',
    );
  });
});
