import { CurrencyPipe } from '@angular/common';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { AppContextService } from '../../../../core/services/app-context.service';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import {
  clearControlValidity,
  syncControlValidity,
} from '../../../../shared/utils/form-validation.util';
import { CustomerRecord } from '../../../clientes/models/cliente.model';
import { ClientesService } from '../../../clientes/services/clientes.service';
import { StoreBranch } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { ProductInventoryItem } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { PaymentTermCode, SalesReceipt } from '../../models/venta.model';
import { VentasService } from '../../services/ventas.service';
import {
  CambioCantidadLinea,
  CambioDescuentoLinea,
  CarritoPosComponent,
  LineaCarritoCalculada,
} from '../carrito-pos/carrito-pos.component';
import { CatalogoPosComponent } from '../catalogo-pos/catalogo-pos.component';
import { CuotaCronogramaPreview, PagoPosComponent } from '../pago-pos/pago-pos.component';

interface CartLineDraft {
  idProducto: string;
  cantidad: number;
  porcentajeDescuento: number;
  porcentajeDescuentoProveedor: number;
}

// Punto de venta: orquesta cabecera de comprobante/cliente, catálogo, carrito y cobro
@Component({
  selector: 'app-sale-register',
  imports: [CurrencyPipe, FormsModule, CatalogoPosComponent, CarritoPosComponent, PagoPosComponent],
  templateUrl: './sale-register.component.html',
  styleUrl: './sale-register.component.css',
})
export class SaleRegisterComponent {
  private readonly ventasService = inject(VentasService);
  private readonly productosService = inject(ProductosService);
  private readonly clientesService = inject(ClientesService);
  protected readonly configService = inject(ConfiguracionService);
  private readonly appContext = inject(AppContextService);
  private readonly authService = inject(AuthService);
  private readonly notificacion = inject(NotificacionService);

  readonly preselectedProductId = input<string | null>(null);
  readonly saleRegistered = output<SalesReceipt>();
  readonly inspectReceipt = output<SalesReceipt>();
  readonly navigateToInvoices = output<void>();
  readonly preselectionConsumed = output<void>();

  private readonly errorSummaryRef = viewChild<ElementRef<HTMLDivElement>>('errorSummary');
  private readonly newClientNameInput = viewChild<ElementRef<HTMLInputElement>>('newClientNameInput');
  private readonly newClientDocInput = viewChild<ElementRef<HTMLInputElement>>('newClientDocInput');

  protected readonly branches = signal<StoreBranch[]>([]);
  protected readonly customers = signal<CustomerRecord[]>([]);
  protected readonly products = signal<ProductInventoryItem[]>([]);
  protected readonly nextReceiptNumber = signal('B001-000001');

  protected readonly selectedLocalId = signal<number>(1);
  protected readonly tipoDocumento = signal<'BOL' | 'FAC'>('BOL');

  protected readonly customerMode = signal<'existing' | 'new'>('existing');
  protected readonly selectedCustomerId = signal<string>('');
  protected readonly newCustomerName = signal('');
  protected readonly newCustomerType = signal<'NAT' | 'JUR'>('NAT');
  protected readonly newCustomerDoc = signal('');

  protected readonly catalogQuery = signal('');
  protected readonly showAllBranchesCatalog = signal(false);
  protected readonly cartDrafts = signal<CartLineDraft[]>([]);

  protected readonly tipoPago = signal<PaymentTermCode>('CON');
  protected readonly selectedPayMethodId = signal<number>(1);
  protected readonly nroOperacion = signal('');
  protected readonly montoInicial = signal<number>(0);
  protected readonly numeroCuotas = signal<number>(2);
  protected readonly diasEntreCuotas = signal<number>(30);

  protected readonly isSubmitting = signal(false);
  protected readonly validationErrors = signal<string[]>([]);
  protected readonly lastEmittedReceipt = signal<SalesReceipt | null>(null);
  protected readonly statusAnnouncement = signal('');

  protected readonly selectedBranch = computed(
    () =>
      this.branches().find((b) => b.idLocal === this.selectedLocalId()) ??
      this.branches()[0],
  );

  protected readonly selectedExistingCustomer = computed(
    () =>
      this.customers().find((c) => c.idCliente === this.selectedCustomerId()) ??
      this.customers()[0],
  );

  protected readonly filteredCatalog = computed(() => {
    const query = this.catalogQuery().trim().toLowerCase();
    const localId = this.selectedLocalId();
    const showAll = this.showAllBranchesCatalog();

    return this.products().filter((prod) => {
      const matchesBranch = showAll || prod.idLocal === localId;
      const matchesQuery =
        !query ||
        prod.descProducto.toLowerCase().includes(query) ||
        prod.codigoProducto.toLowerCase().includes(query) ||
        prod.codigoBarra.toLowerCase().includes(query) ||
        prod.marca.toLowerCase().includes(query) ||
        prod.categoriaHija.toLowerCase().includes(query);
      return matchesBranch && matchesQuery;
    });
  });

  protected readonly cartLines = computed<LineaCarritoCalculada[]>(() => {
    const productMap = new Map(this.products().map((p) => [p.idProducto, p]));
    const lines: LineaCarritoCalculada[] = [];

    for (const draft of this.cartDrafts()) {
      const product = productMap.get(draft.idProducto);
      if (!product) continue;

      const gross = product.precioVenta * draft.cantidad;
      const pctStore = Math.min(100, Math.max(0, Number(draft.porcentajeDescuento) || 0));
      const pctProv = Math.min(100 - pctStore, Math.max(0, Number(draft.porcentajeDescuentoProveedor) || 0));
      const importeDescuento = Number(((gross * pctStore) / 100).toFixed(2));
      const importeDescuentoProveedor = Number(((gross * pctProv) / 100).toFixed(2));
      const importeDescuentoTotal = Number((importeDescuento + importeDescuentoProveedor).toFixed(2));
      const importeFinal = Math.max(0, Number((gross - importeDescuentoTotal).toFixed(2)));

      lines.push({
        product,
        cantidad: draft.cantidad,
        porcentajeDescuento: pctStore,
        porcentajeDescuentoProveedor: pctProv,
        importeDescuento,
        importeDescuentoProveedor,
        importeDescuentoTotal,
        importeFinal,
      });
    }

    return lines;
  });

  protected readonly totalUnits = computed(() =>
    this.cartLines().reduce((sum, item) => sum + item.cantidad, 0),
  );

  protected readonly totalDescuentos = computed(() =>
    Number(this.cartLines().reduce((sum, item) => sum + item.importeDescuentoTotal, 0).toFixed(2)),
  );

  protected readonly totalAmount = computed(() =>
    Number(this.cartLines().reduce((sum, item) => sum + item.importeFinal, 0).toFixed(2)),
  );

  protected readonly subTotalAmount = computed(() =>
    Number((this.totalAmount() / 1.18).toFixed(2)),
  );

  protected readonly igvAmount = computed(() =>
    Number((this.totalAmount() - this.subTotalAmount()).toFixed(2)),
  );

  protected readonly pendingCreditAmount = computed(() => {
    if (this.tipoPago() !== 'CRE') return 0;
    const total = this.totalAmount();
    const initial = Math.min(total, Math.max(0, Number(this.montoInicial()) || 0));
    return Math.max(0, Number((total - initial).toFixed(2)));
  });

  protected readonly cantidadesEnCarrito = computed<Record<string, number>>(() => {
    const mapa: Record<string, number> = {};
    for (const draft of this.cartDrafts()) {
      mapa[draft.idProducto] = draft.cantidad;
    }
    return mapa;
  });

  protected readonly installmentPreview = computed<CuotaCronogramaPreview[]>(() => {
    const pending = this.pendingCreditAmount();
    if (this.tipoPago() !== 'CRE' || pending <= 0) return [];

    const count = Math.max(1, Math.min(6, Math.round(Number(this.numeroCuotas()) || 1)));
    const interval = Math.max(7, Math.round(Number(this.diasEntreCuotas()) || 30));
    const baseQuota = Math.floor((pending / count) * 100) / 100;
    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');

    const rows: CuotaCronogramaPreview[] = [];
    for (let i = 1; i <= count; i++) {
      const amount = i === count ? Number((pending - baseQuota * (count - 1)).toFixed(2)) : baseQuota;
      const due = new Date(now.getTime() + i * interval * 86400000);
      rows.push({
        numeroCuota: i,
        fechaVencimiento: `${due.getFullYear()}-${pad2(due.getMonth() + 1)}-${pad2(due.getDate())}`,
        importeValorCuota: amount,
      });
    }
    return rows;
  });

  protected readonly isInvoiceCustomerMismatch = computed(() => {
    if (this.tipoDocumento() !== 'FAC') return false;
    if (this.customerMode() === 'existing') {
      return this.selectedExistingCustomer()?.tipoPersona !== 'JUR';
    }
    return this.newCustomerType() !== 'JUR';
  });

  protected readonly isBoletaRequiresIdentity = computed(() => {
    if (this.tipoDocumento() !== 'BOL' || this.totalAmount() <= 700) return false;
    const doc =
      this.customerMode() === 'existing'
        ? this.selectedExistingCustomer()?.numeroDocumento?.trim() ?? ''
        : this.newCustomerDoc().trim();
    return !/^\d{8}$|^\d{11}$/.test(doc);
  });

  constructor() {
    const globalBranch = this.appContext.selectedLocalId();
    if (globalBranch !== 'all') {
      this.selectedLocalId.set(globalBranch);
    }

    void this.loadInitialData();

    effect(() => {
      const prodId = this.preselectedProductId();
      const prods = this.products();
      if (!prodId || prods.length === 0) return;
      const product = prods.find((p) => p.idProducto === prodId);
      if (product) {
        this.selectedLocalId.set(product.idLocal);
        this.addProductToCart(product);
        this.lastEmittedReceipt.set(null);
      }
      this.preselectionConsumed.emit();
    });
  }

  private async loadInitialData(): Promise<void> {
    const [branches, customers, products] = await Promise.all([
      this.configService.listarLocales(),
      this.clientesService.listar(),
      this.productosService.listar(),
      this.configService.listarMediosPago(),
    ]);
    this.branches.set(branches);
    this.customers.set(customers);
    this.products.set(products);
    if (!this.selectedCustomerId() && customers.length > 0) {
      const preferred = customers.find((c) => c.tipoPersona === 'NAT') ?? customers[0];
      this.selectedCustomerId.set(preferred.idCliente);
    }
    await this.refreshNextNumber();
  }

  private async refreshNextNumber(): Promise<void> {
    this.nextReceiptNumber.set(
      await this.ventasService.obtenerSiguienteNumero(this.tipoDocumento(), this.selectedLocalId()),
    );
  }

  protected onBranchChange(localId: number): void {
    this.selectedLocalId.set(Number(localId));
    this.validationErrors.set([]);
    void this.refreshNextNumber();
  }

  protected onDocumentTypeChange(docType: 'BOL' | 'FAC'): void {
    this.tipoDocumento.set(docType);
    if (docType === 'FAC') {
      if (this.customerMode() === 'existing' && this.selectedExistingCustomer()?.tipoPersona !== 'JUR') {
        const firstJur = this.customers().find((c) => c.tipoPersona === 'JUR');
        if (firstJur) this.selectedCustomerId.set(firstJur.idCliente);
      } else if (this.customerMode() === 'new') {
        this.newCustomerType.set('JUR');
      }
    }
    this.validationErrors.set([]);
    void this.refreshNextNumber();
  }

  protected onCustomerModeChange(mode: 'existing' | 'new'): void {
    this.customerMode.set(mode);
    if (mode === 'new' && this.tipoDocumento() === 'FAC') {
      this.newCustomerType.set('JUR');
    }
    this.validationErrors.set([]);
  }

  protected async lookupDocumentDemo(): Promise<void> {
    const doc = this.newCustomerDoc().trim();
    const isValidRuc = this.newCustomerType() === 'JUR' && /^\d{11}$/.test(doc);
    const isValidDni = this.newCustomerType() === 'NAT' && /^\d{8}$/.test(doc);

    if (!isValidRuc && !isValidDni) {
      this.statusAnnouncement.set(
        this.newCustomerType() === 'JUR'
          ? 'Ingresa un RUC válido de 11 dígitos antes de consultar.'
          : 'Ingresa un DNI válido de 8 dígitos antes de consultar.',
      );
      return;
    }

    const found = await this.clientesService.buscarPorDocumento(
      isValidRuc ? 'RUC' : 'DNI',
      doc,
    );
    if (found) {
      this.newCustomerName.set(found.razonSocial);
      this.statusAnnouncement.set(`Cliente ${found.razonSocial} encontrado.`);
      return;
    }

    if (isValidRuc) {
      this.newCustomerName.set(`COMERCIAL PERÚ ${doc.slice(-4)} S.A.C.`);
      this.statusAnnouncement.set(`RUC ${doc} validado en padrón SUNAT (simulación).`);
      return;
    }
    this.newCustomerName.set(`Carlos Alberto Quispe (${doc.slice(-3)})`);
    this.statusAnnouncement.set(`DNI ${doc} validado en padrón RENIEC (simulación).`);
  }

  protected onControlBlur(event: Event): void {
    syncControlValidity(event.target as HTMLInputElement);
  }

  protected onControlInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.getAttribute('aria-invalid') === 'true' && input.validity.valid) {
      clearControlValidity(input);
    }
  }

  protected alCambiarCantidadLinea(cambio: CambioCantidadLinea): void {
    this.updateCartQuantity(cambio.idProducto, cambio.delta);
  }

  protected alCambiarDescuentoLinea(cambio: CambioDescuentoLinea): void {
    this.updateLineDiscount(cambio.idProducto, cambio.campo, cambio.valor);
  }

  protected addProductToCart(product: ProductInventoryItem): void {
    if (product.stockActual <= 0) {
      this.statusAnnouncement.set(`${product.descProducto} no tiene stock disponible.`);
      return;
    }

    this.lastEmittedReceipt.set(null);
    this.validationErrors.set([]);

    this.cartDrafts.update((list) => {
      const existing = list.find((d) => d.idProducto === product.idProducto);
      if (existing) {
        if (existing.cantidad >= product.stockActual) {
          this.statusAnnouncement.set(
            `Stock máximo alcanzado (${product.stockActual}) para ${product.descProducto}.`,
          );
          return list;
        }
        return list.map((d) =>
          d.idProducto === product.idProducto ? { ...d, cantidad: d.cantidad + 1 } : d,
        );
      }

      const autoProvDiscount =
        product.ofertaActiva && product.porcentajeOferta ? product.porcentajeOferta : 0;

      return [
        ...list,
        {
          idProducto: product.idProducto,
          cantidad: 1,
          porcentajeDescuento: 0,
          porcentajeDescuentoProveedor: autoProvDiscount,
        },
      ];
    });

    this.statusAnnouncement.set(`Agregado al comprobante: ${product.descProducto}.`);
  }

  protected updateCartQuantity(idProducto: string, delta: number): void {
    const product = this.products().find((p) => p.idProducto === idProducto);
    if (!product) return;

    this.cartDrafts.update((list) =>
      list
        .map((d) => {
          if (d.idProducto !== idProducto) return d;
          const next = Math.min(product.stockActual, d.cantidad + delta);
          return { ...d, cantidad: next };
        })
        .filter((d) => d.cantidad > 0),
    );
  }

  protected updateLineDiscount(
    idProducto: string,
    field: 'porcentajeDescuento' | 'porcentajeDescuentoProveedor',
    rawValue: number,
  ): void {
    const clamped = Math.min(50, Math.max(0, Number(rawValue) || 0));
    this.cartDrafts.update((list) =>
      list.map((d) => (d.idProducto === idProducto ? { ...d, [field]: clamped } : d)),
    );
  }

  protected removeFromCart(idProducto: string): void {
    this.cartDrafts.update((list) => list.filter((d) => d.idProducto !== idProducto));
    this.statusAnnouncement.set('Producto retirado del comprobante.');
  }

  protected clearCart(): void {
    this.cartDrafts.set([]);
    this.validationErrors.set([]);
    this.statusAnnouncement.set('Detalle de venta limpiado.');
  }

  protected onPaymentTermChange(term: PaymentTermCode): void {
    this.tipoPago.set(term);
    if (term === 'CRE') {
      this.montoInicial.set(Number((this.totalAmount() * 0.3).toFixed(2)));
    } else {
      this.montoInicial.set(0);
    }
    this.validationErrors.set([]);
  }

  protected async onSubmitSale(event: Event): Promise<void> {
    event.preventDefault();
    if (this.isSubmitting()) return;

    const errors: string[] = [];
    let firstInvalidEl: HTMLElement | null = null;

    if (this.cartLines().length === 0) {
      errors.push('Agrega al menos un producto del catálogo para emitir el comprobante.');
    }

    if (this.customerMode() === 'new') {
      const nameEl = this.newClientNameInput()?.nativeElement;
      const docEl = this.newClientDocInput()?.nativeElement;
      if (nameEl && !syncControlValidity(nameEl)) {
        errors.push('Ingresa el nombre o razón social del cliente.');
        firstInvalidEl ??= nameEl;
      }
      const docVal = this.newCustomerDoc().trim();
      const expectedLen = this.newCustomerType() === 'JUR' ? 11 : 8;
      if (!new RegExp(`^\\d{${expectedLen}}$`).test(docVal)) {
        errors.push(
          this.newCustomerType() === 'JUR'
            ? 'El RUC del cliente debe tener exactamente 11 dígitos numéricos.'
            : 'El DNI del cliente debe tener exactamente 8 dígitos numéricos.',
        );
        if (docEl) {
          docEl.setAttribute('aria-invalid', 'true');
          docEl.classList.add('user-invalid-fallback');
          firstInvalidEl ??= docEl;
        }
      }
    }

    if (this.tipoDocumento() === 'FAC') {
      const isJur =
        this.customerMode() === 'existing'
          ? this.selectedExistingCustomer()?.tipoPersona === 'JUR'
          : this.newCustomerType() === 'JUR';
      if (!isJur) {
        errors.push(
          'Para emitir una Factura Electrónica (FAC) debes seleccionar un cliente con RUC (Persona Jurídica).',
        );
      }
    }

    if (this.isBoletaRequiresIdentity()) {
      errors.push(
        'Norma SUNAT: toda Boleta de Venta mayor a S/ 700.00 requiere un DNI (8 dígitos) o RUC válido del cliente.',
      );
    }

    if (this.tipoPago() === 'CRE') {
      const total = this.totalAmount();
      const initVal = Number(this.montoInicial()) || 0;
      if (initVal < 0 || initVal >= total) {
        errors.push(
          'En ventas a crédito, el monto inicial debe ser mayor o igual a S/ 0.00 y menor que el total del comprobante.',
        );
      }
    }

    if (errors.length > 0) {
      this.validationErrors.set(errors);
      this.statusAnnouncement.set(errors[0]);
      setTimeout(() => {
        if (firstInvalidEl) firstInvalidEl.focus();
        else this.errorSummaryRef()?.nativeElement.focus();
      }, 0);
      return;
    }

    this.validationErrors.set([]);
    this.isSubmitting.set(true);

    try {
      const existingCustomer = this.selectedExistingCustomer();
      const isNewCustomer = this.customerMode() === 'new';

      const receipt = await this.ventasService.registrarVenta({
        idLocal: this.selectedLocalId(),
        tipoDocumento: this.tipoDocumento(),
        idCliente: isNewCustomer ? 'new' : existingCustomer.idCliente,
        clienteNombre: isNewCustomer ? this.newCustomerName().trim() : existingCustomer.razonSocial,
        clienteDocumento: isNewCustomer
          ? this.newCustomerDoc().trim()
          : existingCustomer.numeroDocumento,
        tipoPersona: isNewCustomer ? this.newCustomerType() : existingCustomer.tipoPersona,
        idMediPago: this.selectedPayMethodId(),
        tipoPago: this.tipoPago(),
        montoInicial: this.tipoPago() === 'CRE' ? Number(this.montoInicial()) || 0 : this.totalAmount(),
        numeroCuotas: this.numeroCuotas(),
        diasEntreCuotas: this.diasEntreCuotas(),
        nroOperacion: this.nroOperacion(),
        vendedorCodigo: this.authService.currentUserEmail() ?? 'ADMIN-01',
        items: this.cartDrafts().map((d) => ({
          idProducto: d.idProducto,
          cantidad: d.cantidad,
          porcentajeDescuento: Number(d.porcentajeDescuento) || 0,
          porcentajeDescuentoProveedor: Number(d.porcentajeDescuentoProveedor) || 0,
        })),
      });

      this.lastEmittedReceipt.set(receipt);
      this.cartDrafts.set([]);
      this.nroOperacion.set('');
      this.montoInicial.set(0);
      if (isNewCustomer) {
        this.customerMode.set('existing');
        this.selectedCustomerId.set(receipt.idCliente);
        this.newCustomerName.set('');
        this.newCustomerDoc.set('');
      }

      // Recargo productos y correlativo fresco desde el servicio (en API real viene actualizado desde SQL Server)
      this.products.set(await this.productosService.listar());
      await this.refreshNextNumber();

      const mensaje = `Venta ${receipt.numeroComprobante} registrada por S/ ${receipt.importeTotal.toFixed(2)}. Stock y Kardex actualizados.`;
      this.statusAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.saleRegistered.emit(receipt);
    } catch (err) {
      const detalleError = extractApiError(err, 'No se pudo emitir el comprobante de venta.');
      this.validationErrors.set([detalleError]);
      this.notificacion.mostrarError(detalleError);
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected startAnotherSale(): void {
    this.lastEmittedReceipt.set(null);
    this.validationErrors.set([]);
  }
}
