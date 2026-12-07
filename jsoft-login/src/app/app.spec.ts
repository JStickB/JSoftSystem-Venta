import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { LOGIN_THEMES } from './core/models/theme.model';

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

    expect(router.url).toBe('/dashboard');
    expect(compiled.querySelector('h1')?.textContent).toContain('Panel de Control Comercial');
    expect(compiled.querySelector('table.sales-table')).toBeTruthy();

    const toggleBtn = compiled.querySelector('header button[aria-controls="dashboard-sidebar"]:not(.lg\\:hidden)') as HTMLButtonElement;
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    toggleBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.dashboard-shell')?.classList.contains('sidebar-hidden')).toBe(true);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });
});
