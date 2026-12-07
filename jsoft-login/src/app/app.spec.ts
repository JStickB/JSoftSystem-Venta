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

  it('should create the app and render login with links to all 8 templates', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Iniciar sesión');
    expect(compiled.querySelectorAll('input[name="login-theme"]').length).toBe(LOGIN_THEMES.length);

    for (const theme of LOGIN_THEMES) {
      const link = compiled.querySelector(`a[href="/plantilla/${theme.id}"]`);
      expect(link).toBeTruthy();
    }
  });

  it('should switch theme and color scheme mode on login', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const violetRadio = compiled.querySelector('#theme-electric-violet') as HTMLInputElement;
    violetRadio.click();
    fixture.detectChanges();
    expect(document.documentElement.dataset['theme']).toBe('electric-violet');

    const darkRadio = compiled.querySelector('#scheme-dark') as HTMLInputElement;
    darkRadio.click();
    fixture.detectChanges();
    const meta = document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement | null;
    expect(meta?.content).toBe('dark');
  });

  it('should navigate to a theme template and render controls + sortable table', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/plantilla/crimson-rose');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(document.documentElement.dataset['theme']).toBe('crimson-rose');
    expect(compiled.querySelector('h1')?.textContent).toContain('Plantilla Carmesí Rosa');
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
});
