import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { API_BASE_URL } from './core/config/api.config';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { isSameOriginUrl, sanitizeInternalReturnUrl } from './core/security/origin-validator.util';
import { ListaProductosPage } from './features/productos/pages/lista-productos/lista-productos.page';

const SESION_API_MOCK = {
  hasSucceeded: true,
  value: {
    token: 'jwt-token-seguro-test',
    expiraEnUtc: new Date(Date.now() + 3600_000).toISOString(),
    idUsuario: '11111111-1111-1111-1111-111111111111',
    codigoUsuario: 'ADMIN01',
    nombreCompleto: 'Carlos Becerra',
    correo: 'admin@jsoft.pe',
    idLocal: 1,
    nombreLocal: 'Sede Central',
    perfiles: ['Administrador General'],
    opciones: ['VENTAS', 'INVENTARIO', 'COBRANZAS', 'COMPRAS', 'CONFIGURACION'],
  },
};

// Autentico una sesión API simulada contra POST /api/autenticacion/login para pruebas de módulos privados
async function autenticarSesionApi(authService: AuthService, httpMock: HttpTestingController): Promise<void> {
  const loginPromise = authService.login('admin@jsoft.pe', 'clave-valida-123');
  const req = httpMock.expectOne('http://localhost:5080/api/autenticacion/login');
  req.flush(SESION_API_MOCK);
  await loginPromise;
}

// Respondo automáticamente a las peticiones GET de hidratación con arreglos vacíos o datos de prueba
function responderPeticionesPendientes(
  httpMock: HttpTestingController,
  overrides: Record<string, unknown> = {},
): void {
  const pending = httpMock.match(() => true);
  for (const req of pending) {
    const matchKey = Object.keys(overrides).find((k) => req.request.url.endsWith(k));
    if (matchKey) {
      req.flush({ hasSucceeded: true, value: overrides[matchKey] });
    } else {
      req.flush({ hasSucceeded: true, value: [] });
    }
  }
}

async function waitForHttpRequest(httpMock: HttpTestingController, url: string) {
  for (let i = 0; i < 40; i++) {
    const matches = httpMock.match(url);
    if (matches.length > 0) {
      return matches[0];
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return httpMock.expectOne(url);
}

describe('AppComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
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
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: 'http://localhost:5080' },
      ],
    }).compileComponents();
  });

  it('should create the app and render Aurora Cobalto login without hardcoded password', async () => {
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const passwordInput = compiled.querySelector('#password') as HTMLInputElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Iniciar sesión');
    expect(document.documentElement.dataset['theme']).toBe('aurora-cobalt');
    expect(passwordInput.value).toBe('');
  });

  it('should block unauthenticated navigation to private ERP modules via authGuard', async () => {
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppComponent);

    const navPromise = router.navigateByUrl('/clientes');
    const perfilReq = await waitForHttpRequest(
      httpMock,
      'http://localhost:5080/api/autenticacion/perfil',
    );
    expect(perfilReq.request.withCredentials).toBe(true);
    perfilReq.flush({}, { status: 401, statusText: 'Unauthorized' });

    await navPromise;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toContain('/?returnUrl=%2Fclientes');
  });

  it('should hydrate session from HttpOnly cookie via /perfil on reload or new tab without sessionStorage', async () => {
    const router = TestBed.inject(Router);
    const authService = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppComponent);

    const navPromise = router.navigateByUrl('/clientes');
    const perfilReq = await waitForHttpRequest(
      httpMock,
      'http://localhost:5080/api/autenticacion/perfil',
    );
    expect(perfilReq.request.withCredentials).toBe(true);
    expect(perfilReq.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    perfilReq.flush({
      hasSucceeded: true,
      value: {
        idUsuario: '11111111-1111-1111-1111-111111111111',
        codigoUsuario: 'ADMIN01',
        nombreCompleto: 'Carlos Becerra',
        correo: 'admin@jsoft.pe',
        idLocal: 1,
        nombreLocal: 'Sede Central',
        perfiles: ['Administrador General'],
        opciones: ['VENTAS'],
      },
    });

    await navPromise;
    fixture.detectChanges();
    await fixture.whenStable();

    expect(router.url).toBe('/clientes');
    expect(authService.isAuthenticated()).toBe(true);
    expect(sessionStorage.length).toBe(0);
  });

  it('should switch color scheme mode on login while keeping Aurora Cobalto fixed', async () => {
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

  it('should reject invalid credentials (401) from API without falling back to demo mode', async () => {
    const authService = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);

    const loginPromise = authService.login('admin@jsoft.pe', 'clave-incorrecta');
    const req = httpMock.expectOne('http://localhost:5080/api/autenticacion/login');
    req.flush(
      { hasSucceeded: false, value: { ERRORS: 'Credenciales inválidas.' } },
      { status: 401, statusText: 'Unauthorized' },
    );

    const outcome = await loginPromise;
    expect(outcome.ok).toBe(false);
    expect(outcome.error).toContain('Credenciales inválidas');
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('should send HttpOnly cookie credentials only to trusted API origin, keep sessionStorage empty, and block spoofed origins + Open Redirect', async () => {
    const authService = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpClient);
    const httpMock = TestBed.inject(HttpTestingController);

    const loginPromise = authService.login('admin@jsoft.pe', 'clave-valida-123');
    const loginReq = httpMock.expectOne('http://localhost:5080/api/autenticacion/login');
    expect(loginReq.request.withCredentials).toBe(true);
    loginReq.flush({
      hasSucceeded: true,
      value: {
        token: 'jwt-token-seguro-test',
        expiraEnUtc: new Date(Date.now() + 3600_000).toISOString(),
        idUsuario: '11111111-1111-1111-1111-111111111111',
        codigoUsuario: 'ADMIN01',
        nombreCompleto: 'Carlos Becerra',
        correo: 'admin@jsoft.pe',
        idLocal: 1,
        nombreLocal: 'Sede Central',
        perfiles: ['Administrador General'],
        opciones: ['VENTAS'],
      },
    });
    await loginPromise;

    // Verifico que con Cookies HttpOnly nunca se guarda el JWT en sessionStorage
    expect(sessionStorage.length).toBe(0);

    http.get('http://localhost:5080/api/productos').subscribe();
    const apiReq = httpMock.expectOne('http://localhost:5080/api/productos');
    expect(apiReq.request.withCredentials).toBe(true);
    expect(apiReq.request.headers.get('X-Requested-With')).toBe('XMLHttpRequest');
    expect(apiReq.request.headers.has('Authorization')).toBe(false);
    apiReq.flush({ hasSucceeded: true, value: [] });

    http.get('http://localhost:5080.evil.example/api/productos').subscribe();
    const spoofedReq = httpMock.expectOne('http://localhost:5080.evil.example/api/productos');
    expect(spoofedReq.request.withCredentials).toBe(false);
    expect(spoofedReq.request.headers.has('Authorization')).toBe(false);
    spoofedReq.flush({});

    expect(isSameOriginUrl('http://localhost:5080.evil.example/x', 'http://localhost:5080')).toBe(false);
    expect(sanitizeInternalReturnUrl('//evil.com/phish')).toBe('/dashboard');
    expect(sanitizeInternalReturnUrl('https://evil.com')).toBe('/dashboard');
    expect(sanitizeInternalReturnUrl('/clientes')).toBe('/clientes');
    expect(sanitizeInternalReturnUrl('/ventas/nueva-venta')).toBe('/ventas/nueva-venta');
  });

  it('should show connection error when backend is unreachable (status 0) instead of falling back to demo mode', async () => {
    const authService = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);

    const loginPromise = authService.login('admin@jsoft.pe', 'clave-valida-123');
    const req = httpMock.expectOne('http://localhost:5080/api/autenticacion/login');
    req.error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });

    const outcome = await loginPromise;
    expect(outcome.ok).toBe(false);
    expect(outcome.error).toContain('No se pudo conectar con el servidor');
    expect(authService.isAuthenticated()).toBe(false);
  });

  it('should navigate from login to MainLayout /dashboard and render 5 sidebar groups (11 lazy routes)', async () => {
    const router = TestBed.inject(Router);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppComponent);
    await router.navigateByUrl('/');
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const emailInput = compiled.querySelector('#email') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#password') as HTMLInputElement;
    emailInput.value = 'admin@jsoft.pe';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'clave-valida-2026';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const submitBtn = compiled.querySelector('button[type="submit"]') as HTMLButtonElement;
    submitBtn.click();
    const loginReq = httpMock.expectOne('http://localhost:5080/api/autenticacion/login');
    loginReq.flush(SESION_API_MOCK);

    await fixture.whenStable();
    fixture.detectChanges();
    responderPeticionesPendientes(httpMock);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/dashboard');
    expect(compiled.querySelector('h1')?.textContent).toContain('Panel de Control Comercial');
    expect(compiled.querySelector('table.sales-table')).toBeTruthy();

    // Verifico 5 grupos y 11 enlaces de navegación modular en el sidebar del MainLayout
    const sidebarGroupHeaders = compiled.querySelectorAll('#dashboard-sidebar nav p');
    const sidebarNavLinks = compiled.querySelectorAll('#dashboard-sidebar nav a');
    expect(sidebarGroupHeaders.length).toBe(5);
    expect(sidebarNavLinks.length).toBe(11);
    expect(compiled.querySelector('header button[popovertarget="user-profile-panel"]')).toBeTruthy();
    expect(compiled.querySelector('header button[popovertarget="header-alerts-panel"]')).toBeTruthy();

    const toggleBtn = compiled.querySelector('header button[aria-controls="dashboard-sidebar"]:not(.lg\\:hidden)') as HTMLButtonElement;
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('true');
    toggleBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.dashboard-shell')?.classList.contains('sidebar-hidden')).toBe(true);
    expect(toggleBtn.getAttribute('aria-expanded')).toBe('false');
  });

  it('should lazy-load dedicated /clientes and /productos feature pages', async () => {
    const router = TestBed.inject(Router);
    const authService = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppComponent);
    await autenticarSesionApi(authService, httpMock);

    await router.navigateByUrl('/clientes');
    fixture.detectChanges();
    responderPeticionesPendientes(httpMock);
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Gestión de clientes');

    await router.navigateByUrl('/productos');
    fixture.detectChanges();
    responderPeticionesPendientes(httpMock);
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Gestión de productos');

    // Verifico que la paginación por defecto de las tablas CRUD sea de 10 registros por página
    const prodDebug = fixture.debugElement.query((el) => el.componentInstance instanceof ListaProductosPage);
    expect((prodDebug?.componentInstance as ListaProductosPage)?.pageSize).toBe(10);
  });

  it('should open /ventas/nueva-venta, validate empty cart, and submit credit sale to POST /api/comprobantes/venta', async () => {
    const router = TestBed.inject(Router);
    const authService = TestBed.inject(AuthService);
    const httpMock = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(AppComponent);

    await autenticarSesionApi(authService, httpMock);

    const mockCatalogs = {
      '/api/empresa/locales': [
        { idLocal: 1, descLocal: 'Sede Central Miraflores', idDistrito: 1, descDireccion: 'Av. Pardo 640', tiEstado: 'ACT' },
      ],
      '/api/empresa/almacenes': [
        { idAlmacen: 1, descAlmacen: 'Almacén Central' },
      ],
      '/api/clientes': [
        {
          idCliente: '22222222-2222-2222-2222-222222222222',
          coCliente: 'CLI-0001',
          tiPersona: 'NAT',
          tipoDocumento: 'DNI',
          numeroDocumento: '45891234',
          nombreCompleto: 'Valeria Mendoza',
          idDistrito: 1,
          tiEstado: 'ACT',
        },
      ],
      '/api/productos': [
        {
          idProducto: '33333333-3333-3333-3333-333333333333',
          codigoProducto: 'LAP-001',
          descProducto: 'Laptop Lenovo ThinkPad E14',
          idCategoria: 1,
          descCategoria: 'Tecnología',
          idMarca: 1,
          descMarca: 'Lenovo',
          coUnidadMedida: 'UND',
          codigoSunatUnidad: 'NIU',
          codigoAfectacionIgv: '10',
          importePrecioVenta: 3200,
          importePrecioCosto: 2500,
          stockTotal: 12,
          stockMinimoTotal: 3,
          tiEstado: 'ACT',
        },
      ],
      '/api/empresa/series': [
        { idSerie: 1, idLocal: 1, tipoDocumento: 'BOL', codigoSerie: 'B001', numeroCorrelativoActual: 10, tiEstado: 'ACT' },
      ],
      '/api/catalogos/maestros': {
        tiposPago: [
          { codigo: '1', descripcion: 'Contado', extra: 'CON' },
          { codigo: '2', descripcion: 'Crédito', extra: 'CRE' },
        ],
      },
    };

    await router.navigateByUrl('/ventas/nueva-venta');
    fixture.detectChanges();
    responderPeticionesPendientes(httpMock, mockCatalogs);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 20));
    responderPeticionesPendientes(httpMock, mockCatalogs);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h2#new-sale-heading')?.textContent).toContain(
      'Registrar nueva venta',
    );

    const submitBtn = compiled.querySelector('form button[type="submit"]') as HTMLButtonElement;
    submitBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[role="alert"]')?.textContent).toContain(
      'Agrega al menos un producto',
    );

    const addButtons = Array.from(compiled.querySelectorAll('article button')).filter((b) =>
      b.textContent?.includes('Agregar'),
    ) as HTMLButtonElement[];
    expect(addButtons.length).toBeGreaterThan(0);
    addButtons[0].click();
    fixture.detectChanges();

    const creditRadio = compiled.querySelector('#term-cre') as HTMLInputElement;
    creditRadio.click();
    fixture.detectChanges();

    submitBtn.click();
    const maestrosReq = await waitForHttpRequest(httpMock, 'http://localhost:5080/api/catalogos/maestros');
    maestrosReq.flush({ hasSucceeded: true, value: mockCatalogs['/api/catalogos/maestros'] });

    const ventaReq = await waitForHttpRequest(httpMock, 'http://localhost:5080/api/comprobantes/venta');
    expect(ventaReq.request.method).toBe('POST');
    expect(ventaReq.request.withCredentials).toBe(true);
    ventaReq.flush({
      hasSucceeded: true,
      value: {
        idComprobante: '44444444-4444-4444-4444-444444444444',
        tipoDocumento: 'BOL',
        numeroComprobante: 'B001-000011',
        idCliente: '22222222-2222-2222-2222-222222222222',
        clienteNombre: 'Valeria Mendoza',
        clienteNumeroDoc: '45891234',
        clienteTipoDoc: 'DNI',
        fechaEmision: '2026-12-22T10:00:00',
        importeSubxTotal: 2711.86,
        importeIgvx: 488.14,
        importeTotal: 3200,
        idMediPago: 1,
        descMedioPago: 'Efectivo',
        codigoTipoPago: 'CRE',
        montoInicial: 960,
        importePendiente: 2240,
        tiEstado: 'ACT',
        idLocal: 1,
        descLocal: 'Sede Central Miraflores',
        estadoEnvioSunat: 'ACEPTADO',
        detalles: [],
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 30));
    responderPeticionesPendientes(httpMock, mockCatalogs);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(compiled.querySelector('section[role="status"]')?.textContent).toContain(
      'Venta registrada',
    );
  });
});
