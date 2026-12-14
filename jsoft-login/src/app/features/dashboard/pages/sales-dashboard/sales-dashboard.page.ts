import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeId } from '../../../../core/models/theme.model';
import { ThemeService } from '../../../../core/services/theme.service';
import { SchemeToggleComponent } from '../../../../shared/components/scheme-toggle/scheme-toggle.component';
import {
  CrudColumnDef,
  CrudFieldDef,
  CrudFilterDef,
  CrudRowItem,
  MasterCrudComponent,
} from '../../components/master-crud/master-crud.component';
import { ReceiptDetailDialogComponent } from '../../components/receipt-detail-dialog.component';
import { SaleRegisterComponent } from '../../components/sale-register/sale-register.component';
import { SalesChartCardComponent } from '../../components/sales-chart-card.component';
import {
  CompanyFiscalConfig,
  DashboardSectionId,
  DocumentTypeCode,
  IgvAffectationCode,
  PaymentTermCode,
  PeriodFilter,
  SalesReceipt,
  SunatDocumentTypeCode,
  SunatStatusCode,
} from '../../models/sales-schema.model';
import { SalesDataService } from '../../services/sales-data.service';

interface NavItem {
  id: DashboardSectionId;
  label: string;
  badge?: string;
}

interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

const COLLATOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

@Component({
  selector: 'app-sales-dashboard-page',
  imports: [
    CurrencyPipe,
    FormsModule,
    SchemeToggleComponent,
    SalesChartCardComponent,
    ReceiptDetailDialogComponent,
    SaleRegisterComponent,
    MasterCrudComponent,
  ],
  templateUrl: './sales-dashboard.page.html',
  styleUrl: './sales-dashboard.page.css',
})
export class SalesDashboardPage {
  protected readonly salesData = inject(SalesDataService);
  protected readonly themeService = inject(ThemeService);
  protected readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly pageTitle = inject(Title);

  readonly initialSection = input<DashboardSectionId | undefined>(undefined);

  protected readonly receiptDialog = viewChild(ReceiptDetailDialogComponent);
  protected readonly receiptsTable = viewChild<ElementRef<HTMLTableElement>>('receiptsTable');
  private readonly profilePopoverRef = viewChild<ElementRef<HTMLElement>>('profilePopover');
  private readonly alertsPopoverRef = viewChild<ElementRef<HTMLElement>>('alertsPopover');
  private readonly profileDialogRef = viewChild<ElementRef<HTMLDialogElement>>('profileDialog');
  private readonly noteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('noteDialog');
  private readonly voidDialogRef = viewChild<ElementRef<HTMLDialogElement>>('voidDialog');

  protected readonly activeSection = signal<DashboardSectionId>('overview');
  protected readonly preselectedProductForSale = signal<string | null>(null);
  protected readonly mobileNavOpen = signal(false);
  protected readonly desktopSidebarOpen = signal(true);
  protected readonly selectedReceipt = signal<SalesReceipt | null>(null);
  protected readonly liveAnnouncement = signal('');

  // Filtros y ordenamiento para la tabla de comprobantes
  protected readonly searchQuery = signal('');
  protected readonly docFilter = signal<DocumentTypeCode | 'ALL'>('ALL');
  protected readonly termFilter = signal<PaymentTermCode | 'ALL'>('ALL');
  protected readonly sunatStatusFilter = signal<SunatStatusCode | 'ALL'>('ALL');
  protected readonly sortColumn = signal<'numero' | 'cliente' | 'total' | 'pendiente'>('numero');
  protected readonly sortDirection = signal<'ascending' | 'descending'>('descending');

  // Estado del modal para emitir Notas de Crédito (07) o Notas de Débito (08)
  protected readonly noteOriginReceipt = signal<SalesReceipt | null>(null);
  protected readonly noteType = signal<'NCR' | 'NDB'>('NCR');
  protected readonly noteReasonCode = signal('01');
  protected readonly noteSustento = signal('');
  protected readonly noteAmount = signal<number>(0);
  protected readonly noteFullVoid = signal(true);

  // Motivos oficiales SUNAT: Catálogo 09 (Notas de Crédito) y Catálogo 10 (Notas de Débito)
  protected readonly creditNoteReasons = [
    { code: '01', label: '01 — Anulación de la operación' },
    { code: '02', label: '02 — Anulación por error en el RUC' },
    { code: '04', label: '04 — Descuento global' },
    { code: '06', label: '06 — Devolución total' },
    { code: '07', label: '07 — Devolución por ítem' },
  ] as const;

  protected readonly debitNoteReasons = [
    { code: '01', label: '01 — Intereses por mora' },
    { code: '02', label: '02 — Aumento en el valor' },
    { code: '03', label: '03 — Penalidades / otros conceptos' },
  ] as const;

  // Estado del modal para Comunicación de Baja (RA) o Resumen Diario de anulación (RC)
  protected readonly voidOriginReceipt = signal<SalesReceipt | null>(null);
  protected readonly voidReason = signal('');

  // Borrador editable de configuración fiscal de la empresa y nueva serie
  protected readonly fiscalDraft = signal<CompanyFiscalConfig>({ ...this.salesData.companyConfig() });
  protected readonly fiscalSavedNotice = signal('');
  protected readonly newSeriesLocalId = signal<number>(1);
  protected readonly newSeriesType = signal<DocumentTypeCode>('FAC');
  protected readonly newSeriesCode = signal('');

  // Medio de pago que uso al cobrar una cuota
  protected readonly selectedPayMethodId = signal<number>(1);

  // Filtro por dominio en la vista de arquitectura BD
  protected readonly schemaDomainFilter = signal<string>('ALL');

  // Pestaña activa en locales y catálogos
  protected readonly settingsTab = signal<'branches' | 'categories' | 'payments' | 'fiscal'>('branches');

  protected readonly navGroups: readonly NavGroup[] = [
    {
      id: 'main',
      label: 'Principal',
      items: [{ id: 'overview', label: 'Resumen comercial' }],
    },
    {
      id: 'sales',
      label: 'Ventas y caja',
      items: [
        { id: 'invoices', label: 'Comprobantes y caja' },
        { id: 'collections', label: 'Cobranzas y cuotas' },
      ],
    },
    {
      id: 'warehouse',
      label: 'Almacén y compras',
      items: [
        { id: 'products', label: 'Productos' },
        { id: 'inventory', label: 'Inventario y kardex' },
        { id: 'suppliers', label: 'Proveedores' },
        { id: 'purchases', label: 'Compras' },
      ],
    },
    {
      id: 'commercial',
      label: 'Gestión comercial',
      items: [
        { id: 'customers', label: 'Clientes' },
        { id: 'offers', label: 'Ofertas y descuentos' },
      ],
    },
    {
      id: 'system',
      label: 'Configuración y sistema',
      items: [
        { id: 'users', label: 'Usuarios y perfiles' },
        { id: 'settings', label: 'Locales y catálogos' },
      ],
    },
  ];

  // Configuración de columnas, filtros y formularios para los CRUD maestros

  protected readonly customerColumns: readonly CrudColumnDef[] = [
    { key: 'numeroDocumento', label: 'Documento', subKey: 'docTipoLabel' },
    { key: 'tipoPersonaLabel', label: 'Tipo persona', badge: true },
    { key: 'correo', label: 'Contacto / Ubicación', subKey: 'contactoSub' },
  ];
  protected readonly customerFilters: readonly CrudFilterDef[] = [
    { key: 'tipoPersonaLabel', label: 'Tipo persona', allLabel: 'Todos los tipos' },
    { key: 'distrito', label: 'Distrito', allLabel: 'Todos los distritos' },
  ];
  protected readonly customerFields: readonly CrudFieldDef[] = [
    // Aquí defino los campos de clientes incluyendo lo que hereda de persona
    {
      key: 'tipoPersona',
      label: 'Tipo de persona',
      type: 'select',
      required: true,
      defaultValue: 'JUR',
      section: '1. Datos de Persona (Identidad y ubicación)',
      options: [
        { value: 'NAT', label: 'Persona Natural' },
        { value: 'JUR', label: 'Persona Jurídica (Empresa)' },
      ],
    },
    {
      key: 'tipoDocumento',
      label: 'Tipo documento',
      type: 'select',
      required: true,
      defaultValue: 'RUC',
      section: '1. Datos de Persona (Identidad y ubicación)',
      options: [
        { value: 'RUC', label: 'RUC (11 dígitos)' },
        { value: 'DNI', label: 'DNI (8 dígitos)' },
        { value: 'CE', label: 'Carné de Extranjería' },
      ],
    },
    {
      key: 'numeroDocumento',
      label: 'Número de documento',
      type: 'text',
      required: true,
      placeholder: 'DNI, RUC o CE',
      section: '1. Datos de Persona (Identidad y ubicación)',
    },
    {
      key: 'razonSocial',
      label: 'Razón social',
      type: 'text',
      required: true,
      placeholder: 'Ej. Corporación Lima S.A.C.',
      section: '1. Datos de Persona (Identidad y ubicación)',
      colSpan: 2,
      visibleWhen: { key: 'tipoPersona', values: ['JUR'] },
    },
    {
      key: 'primerNombre',
      label: 'Primer nombre',
      type: 'text',
      required: true,
      placeholder: 'Ej. Valeria',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    {
      key: 'segundoNombre',
      label: 'Segundo nombre',
      type: 'text',
      placeholder: 'Opcional',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    {
      key: 'primerApellido',
      label: 'Primer apellido',
      type: 'text',
      required: true,
      placeholder: 'Ej. Mendoza',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    {
      key: 'segundoApellido',
      label: 'Segundo apellido',
      type: 'text',
      placeholder: 'Ej. Paredes',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    {
      key: 'correo',
      label: 'Correo electrónico',
      type: 'email',
      placeholder: 'contacto@empresa.pe',
      section: '1. Datos de Persona (Identidad y ubicación)',
    },
    {
      key: 'distrito',
      label: 'Distrito',
      type: 'text',
      required: true,
      placeholder: 'Miraflores, Lima',
      section: '1. Datos de Persona (Identidad y ubicación)',
    },
    {
      key: 'direccion',
      label: 'Dirección fiscal / domicilio',
      type: 'text',
      placeholder: 'Av. José Pardo 640',
      section: '1. Datos de Persona (Identidad y ubicación)',
      colSpan: 2,
    },
    // Campos propios de cliente
    {
      key: 'fechaNacimiento',
      label: 'Fecha de nacimiento',
      type: 'date',
      section: '2. Datos de Cliente (Perfil y contacto)',
    },
    {
      key: 'sexo',
      label: 'Sexo',
      type: 'select',
      defaultValue: '',
      section: '2. Datos de Cliente (Perfil y contacto)',
      options: [
        { value: '', label: 'No especificado' },
        { value: 'M', label: 'Masculino' },
        { value: 'F', label: 'Femenino' },
      ],
    },
    {
      key: 'profesion',
      label: 'Profesión',
      type: 'text',
      placeholder: 'Ej. Administración de Empresas',
      section: '2. Datos de Cliente (Perfil y contacto)',
    },
    {
      key: 'cargo',
      label: 'Cargo',
      type: 'text',
      placeholder: 'Ej. Gerente de Compras',
      section: '2. Datos de Cliente (Perfil y contacto)',
    },
    {
      key: 'nombreContacto',
      label: 'Nombre de contacto',
      type: 'text',
      placeholder: 'Persona de contacto',
      section: '2. Datos de Cliente (Perfil y contacto)',
    },
    {
      key: 'telefono',
      label: 'Teléfono de contacto',
      type: 'text',
      placeholder: '987654321',
      section: '2. Datos de Cliente (Perfil y contacto)',
    },
    {
      key: 'direccionContacto',
      label: 'Dirección de contacto',
      type: 'text',
      placeholder: 'Dirección de entrega o referencia',
      section: '2. Datos de Cliente (Perfil y contacto)',
      colSpan: 2,
    },
  ];

  protected readonly productColumns: readonly CrudColumnDef[] = [
    { key: 'categoriaPadre', label: 'Categoría / Marca', subKey: 'marcaSub' },
    { key: 'precioVentaFmt', label: 'Precio venta / Costo', subKey: 'precioCostoFmt', align: 'end' },
    { key: 'stockLabel', label: 'Stock actual', badge: true, align: 'end' },
  ];
  protected readonly productFilters: readonly CrudFilterDef[] = [
    { key: 'categoriaPadre', label: 'Categoría', allLabel: 'Todas las categorías' },
    { key: 'marca', label: 'Marca', allLabel: 'Todas las marcas' },
  ];
  protected readonly productFields: readonly CrudFieldDef[] = [
    { key: 'codigoProducto', label: 'Código SKU', type: 'text', required: true, placeholder: 'Ej. LAP-LEN-T14', section: '1. Identificación y clasificación' },
    { key: 'codigoExterno', label: 'Código externo', type: 'text', placeholder: 'Ej. LEN-E14G6', section: '1. Identificación y clasificación' },
    { key: 'unidadMedida', label: 'Unidad de medida', type: 'text', required: true, defaultValue: 'UND', section: '1. Identificación y clasificación' },
    {
      key: 'codigoUnidadSunat',
      label: 'Unidad SUNAT (Cat. 03)',
      type: 'select',
      required: true,
      defaultValue: 'NIU',
      section: '1. Identificación y clasificación',
      options: [
        { value: 'NIU', label: 'NIU — Unidad (bienes)' },
        { value: 'ZZ', label: 'ZZ — Servicio' },
        { value: 'BX', label: 'BX — Caja' },
        { value: 'KGM', label: 'KGM — Kilogramo' },
      ],
    },
    {
      key: 'afectacionIgv',
      label: 'Afectación IGV (Cat. 07)',
      type: 'select',
      required: true,
      defaultValue: '10',
      section: '1. Identificación y clasificación',
      options: [
        { value: '10', label: '10 — Gravado (IGV 18%)' },
        { value: '20', label: '20 — Exonerado (0%)' },
        { value: '30', label: '30 — Inafecto (0%)' },
      ],
    },
    { key: 'descProducto', label: 'Nombre del producto', type: 'text', required: true, placeholder: 'Descripción comercial', section: '1. Identificación y clasificación', colSpan: 2 },
    { key: 'categoriaPadre', label: 'Categoría', type: 'text', required: true, defaultValue: 'Tecnología', section: '1. Identificación y clasificación' },
    { key: 'marca', label: 'Marca', type: 'text', required: true, placeholder: 'Lenovo, Dell, Epson…', section: '1. Identificación y clasificación' },
    { key: 'precioCosto', label: 'Precio costo (S/)', type: 'number', required: true, defaultValue: 100, section: '2. Precios y control de stock' },
    { key: 'precioVenta', label: 'Precio venta (S/)', type: 'number', required: true, defaultValue: 150, section: '2. Precios y control de stock' },
    { key: 'stockActual', label: 'Stock actual', type: 'number', required: true, defaultValue: 10, section: '2. Precios y control de stock' },
    { key: 'stockMinimo', label: 'Stock mínimo', type: 'number', required: true, defaultValue: 5, section: '2. Precios y control de stock' },
  ];

  protected readonly supplierColumns: readonly CrudColumnDef[] = [
    { key: 'ruc', label: 'Documento', subKey: 'rucLabel' },
    { key: 'contactoNombre', label: 'Contacto comercial', subKey: 'contactoTelefono' },
    { key: 'correo', label: 'Correo / Distrito', subKey: 'distrito' },
  ];
  protected readonly supplierFilters: readonly CrudFilterDef[] = [
    { key: 'distrito', label: 'Distrito', allLabel: 'Todos los distritos' },
  ];
  protected readonly supplierFields: readonly CrudFieldDef[] = [
    // Campos de persona que hereda proveedor
    {
      key: 'tipoPersona',
      label: 'Tipo de persona',
      type: 'select',
      required: true,
      defaultValue: 'JUR',
      section: '1. Datos de Persona (Identidad y ubicación)',
      options: [
        { value: 'JUR', label: 'Persona Jurídica (Empresa)' },
        { value: 'NAT', label: 'Persona Natural' },
      ],
    },
    {
      key: 'tipoDocumento',
      label: 'Tipo documento',
      type: 'select',
      required: true,
      defaultValue: 'RUC',
      section: '1. Datos de Persona (Identidad y ubicación)',
      options: [
        { value: 'RUC', label: 'RUC (11 dígitos)' },
        { value: 'DNI', label: 'DNI (8 dígitos)' },
      ],
    },
    { key: 'ruc', label: 'Número de documento', type: 'text', required: true, placeholder: '20548912031', section: '1. Datos de Persona (Identidad y ubicación)' },
    {
      key: 'razonSocial',
      label: 'Razón social',
      type: 'text',
      required: true,
      placeholder: 'Ej. TechWholesale Perú S.A.C.',
      section: '1. Datos de Persona (Identidad y ubicación)',
      colSpan: 2,
      visibleWhen: { key: 'tipoPersona', values: ['JUR'] },
    },
    {
      key: 'primerNombre',
      label: 'Nombres',
      type: 'text',
      required: true,
      placeholder: 'Ej. Ricardo',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    {
      key: 'primerApellido',
      label: 'Apellidos',
      type: 'text',
      required: true,
      placeholder: 'Ej. Salinas',
      section: '1. Datos de Persona (Identidad y ubicación)',
      visibleWhen: { key: 'tipoPersona', values: ['NAT'] },
    },
    { key: 'correo', label: 'Correo electrónico', type: 'email', required: true, placeholder: 'ventas@proveedor.pe', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'distrito', label: 'Distrito', type: 'text', required: true, placeholder: 'San Isidro, Lima', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'direccion', label: 'Dirección fiscal', type: 'text', placeholder: 'Av. Rivera Navarrete 510', section: '1. Datos de Persona (Identidad y ubicación)', colSpan: 2 },
    // Campos propios de proveedor
    { key: 'contactoNombre', label: 'Nombre de contacto', type: 'text', required: true, placeholder: 'Ejecutivo comercial', section: '2. Datos de Proveedor (Contacto comercial)' },
    { key: 'contactoTelefono', label: 'Teléfono de contacto', type: 'text', required: true, placeholder: '987451203', section: '2. Datos de Proveedor (Contacto comercial)' },
    { key: 'contactoProfesion', label: 'Profesión contacto', type: 'text', placeholder: 'Ej. Administración', section: '2. Datos de Proveedor (Contacto comercial)' },
    { key: 'contactoCargo', label: 'Cargo contacto', type: 'text', placeholder: 'Ej. Ejecutivo de Ventas', section: '2. Datos de Proveedor (Contacto comercial)' },
    { key: 'contactoDireccion', label: 'Dirección de contacto', type: 'text', placeholder: 'Oficina o almacén de despacho', section: '2. Datos de Proveedor (Contacto comercial)', colSpan: 2 },
  ];

  protected readonly offerColumns: readonly CrudColumnDef[] = [
    { key: 'productoNombre', label: 'Producto aplicado', subKey: 'productoCodigo' },
    { key: 'descuentoBadge', label: 'Descuento', badge: true },
    { key: 'vigencia', label: 'Vigencia', subKey: 'minQtyLabel' },
  ];
  protected readonly offerFilters: readonly CrudFilterDef[] = [
    { key: 'productoCodigo', label: 'Producto (SKU)', allLabel: 'Todos los productos' },
  ];
  protected readonly offerFields: readonly CrudFieldDef[] = [
    { key: 'nombreOferta', label: 'Nombre de la campaña', type: 'text', required: true, placeholder: 'Ej. Campaña Corporativa Q4', section: '1. Campaña y producto', colSpan: 2 },
    { key: 'productoCodigo', label: 'Código SKU', type: 'text', required: true, placeholder: 'LAP-LEN-T14', section: '1. Campaña y producto' },
    { key: 'productoNombre', label: 'Producto', type: 'text', required: true, placeholder: 'Nombre del producto', section: '1. Campaña y producto', colSpan: 2 },
    { key: 'porcentajeDescuento', label: 'Descuento (%)', type: 'number', required: true, defaultValue: 5, section: '2. Condiciones y vigencia' },
    { key: 'cantidadMinima', label: 'Cantidad mínima', type: 'number', required: true, defaultValue: 1, section: '2. Condiciones y vigencia' },
    { key: 'fechaInicio', label: 'Fecha inicio', type: 'date', required: true, defaultValue: '2026-12-01', section: '2. Condiciones y vigencia' },
    { key: 'fechaFin', label: 'Fecha fin', type: 'date', required: true, defaultValue: '2026-12-31', section: '2. Condiciones y vigencia' },
  ];

  protected readonly userColumns: readonly CrudColumnDef[] = [
    { key: 'documento', label: 'Documento', subKey: 'docLabel' },
    { key: 'perfil', label: 'Perfil RBAC', badge: true },
    { key: 'correo', label: 'Contacto / Local', subKey: 'localSub' },
  ];
  protected readonly userFilters: readonly CrudFilterDef[] = [
    { key: 'perfil', label: 'Perfil RBAC', allLabel: 'Todos los perfiles' },
    { key: 'local', label: 'Local asignado', allLabel: 'Todos los locales' },
  ];
  protected readonly userFields: readonly CrudFieldDef[] = [
    // Campos de persona que hereda usuario
    {
      key: 'tipoDocumento',
      label: 'Tipo documento',
      type: 'select',
      required: true,
      defaultValue: 'DNI',
      section: '1. Datos de Persona (Identidad y ubicación)',
      options: [
        { value: 'DNI', label: 'DNI (8 dígitos)' },
        { value: 'CE', label: 'Carné de Extranjería' },
      ],
    },
    { key: 'documento', label: 'Número de documento', type: 'text', required: true, placeholder: '45891234', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'correo', label: 'Correo electrónico', type: 'email', required: true, placeholder: 'usuario@jsoft.pe', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'primerNombre', label: 'Primer nombre', type: 'text', required: true, placeholder: 'Ej. Carlos', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'segundoNombre', label: 'Segundo nombre', type: 'text', placeholder: 'Opcional', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'primerApellido', label: 'Primer apellido', type: 'text', required: true, placeholder: 'Ej. Becerra', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'segundoApellido', label: 'Segundo apellido', type: 'text', placeholder: 'Ej. Rojas', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'telefono', label: 'Teléfono', type: 'text', placeholder: '987112233', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'distrito', label: 'Distrito', type: 'text', placeholder: 'Miraflores, Lima', section: '1. Datos de Persona (Identidad y ubicación)' },
    { key: 'direccion', label: 'Dirección', type: 'text', placeholder: 'Av. José Pardo 640', section: '1. Datos de Persona (Identidad y ubicación)', colSpan: 2 },
    // Campos de acceso y perfil del usuario
    { key: 'codigo', label: 'Código usuario', type: 'text', required: true, placeholder: 'Ej. VEND06', section: '2. Datos de Usuario y Acceso (RBAC)' },
    { key: 'profesion', label: 'Profesión', type: 'text', placeholder: 'Ej. Ingeniería de Sistemas', section: '2. Datos de Usuario y Acceso (RBAC)' },
    { key: 'tipoSanguineo', label: 'Tipo sanguíneo', type: 'text', placeholder: 'Ej. O+, A+', section: '2. Datos de Usuario y Acceso (RBAC)' },
    {
      key: 'perfil',
      label: 'Perfil RBAC',
      type: 'select',
      required: true,
      defaultValue: 'Cajero / Vendedor de Tienda',
      section: '2. Datos de Usuario y Acceso (RBAC)',
      options: [
        { value: 'Administrador General', label: 'Administrador General' },
        { value: 'Cajero / Vendedor de Tienda', label: 'Cajero / Vendedor de Tienda' },
        { value: 'Jefe de Almacén y Compras', label: 'Jefe de Almacén y Compras' },
      ],
    },
    {
      key: 'local',
      label: 'Local asignado',
      type: 'select',
      required: true,
      defaultValue: 'Sede Central Miraflores',
      section: '2. Datos de Usuario y Acceso (RBAC)',
      options: [
        { value: 'Sede Central Miraflores', label: 'Sede Central Miraflores' },
        { value: 'Tienda MegaPlaza Norte', label: 'Tienda MegaPlaza Norte' },
        { value: 'Sucursal Arequipa Cayma', label: 'Sucursal Arequipa Cayma' },
      ],
    },
  ];

  protected readonly branchColumns: readonly CrudColumnDef[] = [
    { key: 'descAlmacen', label: 'Almacén vinculado', badge: true },
    { key: 'direccion', label: 'Dirección / Distrito', subKey: 'distrito' },
  ];
  protected readonly branchFields: readonly CrudFieldDef[] = [
    { key: 'descLocal', label: 'Nombre del local', type: 'text', required: true, placeholder: 'Ej. Sucursal Cusco Centro' },
    { key: 'descAlmacen', label: 'Almacén asignado', type: 'text', required: true, placeholder: 'Ej. Almacén Cusco' },
    { key: 'direccion', label: 'Dirección', type: 'text', required: true, placeholder: 'Av. El Sol 420' },
    { key: 'distrito', label: 'Distrito / Ciudad', type: 'text', required: true, placeholder: 'Cusco, Cusco' },
  ];

  protected readonly categoryColumns: readonly CrudColumnDef[] = [
    { key: 'categoriaPadre', label: 'Línea padre', badge: true },
    { key: 'marcaPrincipal', label: 'Marca principal', subKey: 'unidadBase' },
  ];
  protected readonly categoryFilters: readonly CrudFilterDef[] = [
    { key: 'categoriaPadre', label: 'Línea padre', allLabel: 'Todas las líneas' },
  ];
  protected readonly categoryFields: readonly CrudFieldDef[] = [
    { key: 'codigo', label: 'Código', type: 'text', required: true, placeholder: 'CAT-TEC-03' },
    { key: 'nombre', label: 'Nombre de categoría', type: 'text', required: true, placeholder: 'Ej. Redes y Switches' },
    { key: 'categoriaPadre', label: 'Línea padre', type: 'text', required: true, defaultValue: 'Tecnología' },
    { key: 'marcaPrincipal', label: 'Marca principal', type: 'text', required: true, placeholder: 'Cisco, TP-Link…' },
    { key: 'unidadBase', label: 'Unidad base', type: 'text', required: true, defaultValue: 'UND' },
  ];

  protected readonly periodOptions: readonly { value: PeriodFilter; label: string }[] = [
    { value: 'today', label: 'Hoy' },
    { value: 'week', label: '7 días' },
    { value: 'month', label: 'Mes actual' },
  ];

  protected readonly currentOperatorEmail = computed(
    () => this.authService.currentUserEmail() ?? 'admin@jsoft.pe',
  );

  protected readonly currentOperatorName = computed(() => {
    const email = this.currentOperatorEmail();
    if (email === 'admin@jsoft.pe') return 'Carlos Becerra';
    const localPart = email.split('@')[0] || 'Operador';
    return localPart
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  });

  protected readonly currentOperatorInitials = computed(() => {
    const parts = this.currentOperatorName().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return this.currentOperatorName().slice(0, 2).toUpperCase();
  });

  protected readonly totalAlertsCount = computed(
    () => this.salesData.lowStockProducts().length + this.salesData.creditHealth().overdueCount,
  );

  protected readonly currentHeaderMeta = computed(() => {
    switch (this.activeSection()) {
      case 'new-sale':
        return {
          title: 'Registrar nueva venta',
          subtitle: 'Emisión de boletas y facturas · Stock y Kardex en vivo',
        };
      case 'invoices':
        return {
          title: 'Comprobantes y caja',
          subtitle: 'Facturación electrónica, filtros por local y detalle de ítems',
        };
      case 'collections':
        return {
          title: 'Cobranzas y cuotas',
          subtitle: 'Seguimiento de créditos, mora y bitácora de pagos',
        };
      case 'products':
        return {
          title: 'Mantenimiento de productos',
          subtitle: 'Catálogo maestro de SKU, precios, marcas y control de stock mínimo',
        };
      case 'inventory':
        return {
          title: 'Inventario y kardex',
          subtitle: 'Existencias por almacén, alertas de reposición y movimientos',
        };
      case 'suppliers':
        return {
          title: 'Mantenimiento de proveedores',
          subtitle: 'Directorio de proveedores, RUC y contactos comerciales',
        };
      case 'purchases':
        return {
          title: 'Órdenes de compra',
          subtitle: 'Órdenes de abastecimiento dirigidas a cada almacén',
        };
      case 'customers':
        return {
          title: 'Clientes',
          subtitle: 'Maestro de personas naturales y jurídicas (DNI / RUC)',
        };
      case 'offers':
        return {
          title: 'Ofertas y descuentos',
          subtitle: 'Campañas activas por volumen y bonos de proveedor',
        };
      case 'users':
        return {
          title: 'Usuarios y perfiles',
          subtitle: 'Control de acceso RBAC por módulo, opción y operación',
        };
      case 'settings':
        return {
          title: 'Locales y catálogos',
          subtitle: 'Sucursales, almacenes, monedas, series y medios de pago',
        };
      case 'schema':
        return {
          title: 'Análisis BD (27 tablas)',
          subtitle: 'Arquitectura jsoftsystemventa depurada · 7 tablas de turnos excluidas',
        };
      default:
        return {
          title: 'Panel de Control Comercial',
          subtitle: 'Resumen ejecutivo de ventas, margen, cobranzas e inventario',
        };
    }
  });

  // Filtro los comprobantes por texto, documento, pago o estado SUNAT y los ordeno según la columna activa
  protected readonly sortedReceipts = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const doc = this.docFilter();
    const term = this.termFilter();
    const sunatStatus = this.sunatStatusFilter();
    const col = this.sortColumn();
    const dir = this.sortDirection() === 'ascending' ? 1 : -1;

    const list = this.salesData.filteredReceipts().filter((rec) => {
      const matchDoc = doc === 'ALL' || rec.tipoDocumento === doc;
      const matchTerm = term === 'ALL' || rec.tipoPago === term;
      const matchSunat = sunatStatus === 'ALL' || (rec.estadoSunat ?? 'ACEPTADO') === sunatStatus;
      const matchQuery =
        !query ||
        rec.numeroComprobante.toLowerCase().includes(query) ||
        rec.clienteNombre.toLowerCase().includes(query) ||
        rec.clienteDocumento.toLowerCase().includes(query);
      return matchDoc && matchTerm && matchSunat && matchQuery;
    });

    return [...list].sort((a, b) => {
      switch (col) {
        case 'total':
          return (a.importeTotal - b.importeTotal) * dir;
        case 'pendiente':
          return (a.importePendiente - b.importePendiente) * dir;
        case 'cliente':
          return COLLATOR.compare(a.clienteNombre, b.clienteNombre) * dir;
        default:
          return COLLATOR.compare(a.numeroComprobante, b.numeroComprobante) * dir;
      }
    });
  });

  protected readonly schemaDomains = computed(() => [
    'ALL',
    ...Array.from(new Set(this.salesData.activeSchemaTables.map((t) => t.domain))),
  ]);

  protected readonly customerCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.customers().map((c) => {
      const docType = c.tipoDocumento ?? (c.tipoPersona === 'JUR' ? 'RUC' : 'DNI');
      return {
        id: c.idCliente,
        primary: c.razonSocial,
        primarySub: c.codigoCliente,
        estado: c.estado ?? 'ACT',
        values: {
          tipoPersona: c.tipoPersona,
          tipoPersonaLabel: c.tipoPersona === 'JUR' ? 'Jurídica' : 'Natural',
          tipoDocumento: docType,
          numeroDocumento: c.numeroDocumento,
          docTipoLabel: docType,
          razonSocial: c.razonSocial,
          primerNombre: c.primerNombre || '',
          segundoNombre: c.segundoNombre || '',
          primerApellido: c.primerApellido || '',
          segundoApellido: c.segundoApellido || '',
          correo: c.correo || 'Sin correo',
          distrito: c.distrito,
          direccion: c.direccion || '',
          fechaNacimiento: c.fechaNacimiento || '',
          sexo: c.sexo || '',
          profesion: c.profesion || '',
          cargo: c.cargo || '',
          nombreContacto: c.nombreContacto || '',
          telefono: c.telefono || '',
          direccionContacto: c.direccionContacto || '',
          contactoSub: `${c.telefono ? c.telefono + ' · ' : ''}${c.distrito}`,
        },
      };
    }),
  );

  protected readonly productCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.products().map((p) => ({
      id: p.idProducto,
      primary: p.descProducto,
      primarySub: `${p.codigoProducto} · ${p.unidadMedida}`,
      estado: p.estado ?? 'ACT',
      values: {
        codigoProducto: p.codigoProducto,
        codigoExterno: p.codigoExterno || '',
        descProducto: p.descProducto,
        categoriaPadre: p.categoriaPadre,
        marca: p.marca,
        marcaSub: `${p.marca} · ${p.categoriaHija}`,
        unidadMedida: p.unidadMedida,
        codigoUnidadSunat: p.codigoUnidadSunat ?? 'NIU',
        afectacionIgv: p.afectacionIgv ?? '10',
        precioCosto: p.precioCosto,
        precioVenta: p.precioVenta,
        precioVentaFmt: `S/ ${p.precioVenta.toFixed(2)}`,
        precioCostoFmt: `Costo: S/ ${p.precioCosto.toFixed(2)}`,
        stockActual: p.stockActual,
        stockMinimo: p.stockMinimo,
        stockLabel: `${p.stockActual} / Mín. ${p.stockMinimo}`,
      },
    })),
  );

  protected readonly supplierCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.suppliers().map((s) => ({
      id: s.idProveedor,
      primary: s.razonSocial,
      primarySub: s.codigoProveedor,
      estado: s.estado,
      values: {
        tipoPersona: s.tipoPersona ?? 'JUR',
        tipoDocumento: s.tipoDocumento ?? 'RUC',
        ruc: s.ruc,
        rucLabel: s.tipoDocumento ?? 'RUC',
        razonSocial: s.razonSocial,
        primerNombre: s.primerNombre || '',
        primerApellido: s.primerApellido || '',
        correo: s.correo,
        distrito: s.distrito,
        direccion: s.direccion || '',
        contactoNombre: s.contactoNombre,
        contactoTelefono: s.contactoTelefono,
        contactoProfesion: s.contactoProfesion || '',
        contactoCargo: s.contactoCargo || '',
        contactoDireccion: s.contactoDireccion || '',
      },
    })),
  );

  protected readonly offerCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.offers().map((o) => ({
      id: o.idOferta,
      primary: o.nombreOferta,
      primarySub: o.codigoOferta,
      estado: o.estado,
      values: {
        nombreOferta: o.nombreOferta,
        productoCodigo: o.productoCodigo,
        productoNombre: o.productoNombre,
        porcentajeDescuento: o.porcentajeDescuento,
        descuentoBadge: `-${o.porcentajeDescuento}%`,
        cantidadMinima: o.cantidadMinima,
        fechaInicio: o.fechaInicio,
        fechaFin: o.fechaFin,
        vigencia: `${o.fechaInicio} → ${o.fechaFin}`,
        minQtyLabel: `Mín. ${o.cantidadMinima} unid.`,
      },
    })),
  );

  protected readonly userCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.users().map((u) => ({
      id: u.idUsuario,
      primary: u.nombre,
      primarySub: u.codigo,
      estado: u.estado,
      values: {
        codigo: u.codigo,
        nombre: u.nombre,
        primerNombre: u.primerNombre || '',
        segundoNombre: u.segundoNombre || '',
        primerApellido: u.primerApellido || '',
        segundoApellido: u.segundoApellido || '',
        tipoDocumento: u.tipoDocumento ?? 'DNI',
        documento: u.documento,
        docLabel: u.tipoDocumento ?? 'DNI',
        correo: u.correo,
        telefono: u.telefono,
        distrito: u.distrito || '',
        direccion: u.direccion || '',
        profesion: u.profesion || '',
        tipoSanguineo: u.tipoSanguineo || '',
        perfil: u.perfil,
        local: u.local,
        localSub: `${u.telefono ? u.telefono + ' · ' : ''}${u.local}`,
      },
    })),
  );

  protected readonly branchCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.branchesList().map((b) => ({
      id: String(b.idLocal),
      primary: b.descLocal,
      primarySub: `LOC-0${b.idLocal}`,
      estado: b.estado ?? 'ACT',
      values: {
        descLocal: b.descLocal,
        descAlmacen: b.descAlmacen,
        direccion: b.direccion,
        distrito: b.distrito,
      },
    })),
  );

  protected readonly categoryCrudRows = computed<CrudRowItem[]>(() =>
    this.salesData.categories().map((c) => ({
      id: c.idCategoria,
      primary: c.nombre,
      primarySub: c.codigo,
      estado: c.estado,
      values: {
        codigo: c.codigo,
        nombre: c.nombre,
        categoriaPadre: c.categoriaPadre,
        marcaPrincipal: c.marcaPrincipal,
        unidadBase: c.unidadBase,
      },
    })),
  );

  protected onSaveCustomer(ev: { id?: string; values: Record<string, string> }): void {
    const tipoPersona = ev.values['tipoPersona'] === 'NAT' ? 'NAT' : 'JUR';
    const rawDoc = ev.values['tipoDocumento'];
    const tipoDocumento: 'DNI' | 'RUC' | 'CE' =
      rawDoc === 'DNI' || rawDoc === 'RUC' || rawDoc === 'CE'
        ? rawDoc
        : tipoPersona === 'JUR'
          ? 'RUC'
          : 'DNI';
    const fullName = [
      ev.values['primerNombre'],
      ev.values['segundoNombre'],
      ev.values['primerApellido'],
      ev.values['segundoApellido'],
    ]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ');
    const razonSocial = tipoPersona === 'NAT' ? fullName || ev.values['razonSocial'] || '' : ev.values['razonSocial'] || '';
    const sexoRaw = ev.values['sexo'];
    const sexo: 'M' | 'F' | '' = sexoRaw === 'M' || sexoRaw === 'F' ? sexoRaw : '';

    this.salesData.saveCustomer({
      idCliente: ev.id,
      codigoCliente: '',
      tipoPersona,
      tipoDocumento,
      numeroDocumento: ev.values['numeroDocumento'] || '',
      primerNombre: ev.values['primerNombre'] || '',
      segundoNombre: ev.values['segundoNombre'] || '',
      primerApellido: ev.values['primerApellido'] || '',
      segundoApellido: ev.values['segundoApellido'] || '',
      razonSocial,
      fechaNacimiento: ev.values['fechaNacimiento'] || '',
      sexo,
      profesion: ev.values['profesion'] || '',
      cargo: ev.values['cargo'] || '',
      nombreContacto: ev.values['nombreContacto'] || '',
      telefono: ev.values['telefono'] || '',
      direccion: ev.values['direccion'] || '',
      direccionContacto: ev.values['direccionContacto'] || '',
      distrito: ev.values['distrito'] || 'Lima',
      correo: ev.values['correo'] || '',
    });
  }

  protected onSaveProduct(ev: { id?: string; values: Record<string, string> }): void {
    this.salesData.saveProduct({
      idProducto: ev.id,
      codigoProducto: ev.values['codigoProducto'] || 'SKU-NEW',
      codigoExterno: ev.values['codigoExterno'] || '',
      descProducto: ev.values['descProducto'] || '',
      categoriaPadre: ev.values['categoriaPadre'] || 'Tecnología',
      marca: ev.values['marca'] || 'Genérico',
      unidadMedida: ev.values['unidadMedida'] || 'UND',
      codigoUnidadSunat: ev.values['codigoUnidadSunat'] || 'NIU',
      afectacionIgv: (ev.values['afectacionIgv'] as IgvAffectationCode) || '10',
      precioCosto: Number(ev.values['precioCosto'] || 0),
      precioVenta: Number(ev.values['precioVenta'] || 0),
      stockActual: Number(ev.values['stockActual'] || 0),
      stockMinimo: Number(ev.values['stockMinimo'] || 5),
    });
  }

  protected onSaveSupplier(ev: { id?: string; values: Record<string, string> }): void {
    const tipoPersona = ev.values['tipoPersona'] === 'NAT' ? 'NAT' : 'JUR';
    const natName = [ev.values['primerNombre'], ev.values['primerApellido']]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ');
    this.salesData.saveSupplier({
      idProveedor: ev.id,
      codigoProveedor: '',
      tipoPersona,
      razonSocial: tipoPersona === 'NAT' ? natName || ev.values['razonSocial'] || '' : ev.values['razonSocial'] || '',
      primerNombre: ev.values['primerNombre'] || '',
      primerApellido: ev.values['primerApellido'] || '',
      tipoDocumento: ev.values['tipoDocumento'] === 'DNI' ? 'DNI' : 'RUC',
      ruc: ev.values['ruc'] || '',
      contactoNombre: ev.values['contactoNombre'] || '',
      contactoTelefono: ev.values['contactoTelefono'] || '',
      contactoProfesion: ev.values['contactoProfesion'] || '',
      contactoCargo: ev.values['contactoCargo'] || '',
      contactoDireccion: ev.values['contactoDireccion'] || '',
      correo: ev.values['correo'] || '',
      direccion: ev.values['direccion'] || '',
      distrito: ev.values['distrito'] || 'Lima',
      estado: 'ACT',
    });
  }

  protected onSaveOffer(ev: { id?: string; values: Record<string, string> }): void {
    this.salesData.saveOffer({
      idOferta: ev.id,
      codigoOferta: '',
      nombreOferta: ev.values['nombreOferta'] || '',
      productoCodigo: ev.values['productoCodigo'] || '',
      productoNombre: ev.values['productoNombre'] || '',
      porcentajeDescuento: Number(ev.values['porcentajeDescuento'] || 5),
      cantidadMinima: Number(ev.values['cantidadMinima'] || 1),
      fechaInicio: ev.values['fechaInicio'] || '2026-12-01',
      fechaFin: ev.values['fechaFin'] || '2026-12-31',
      estado: 'ACT',
    });
  }

  protected onSaveUser(ev: { id?: string; values: Record<string, string> }): void {
    const fullName = [
      ev.values['primerNombre'],
      ev.values['segundoNombre'],
      ev.values['primerApellido'],
      ev.values['segundoApellido'],
    ]
      .map((s) => (s || '').trim())
      .filter(Boolean)
      .join(' ');
    this.salesData.saveUser({
      idUsuario: ev.id,
      codigo: ev.values['codigo'] || '',
      primerNombre: ev.values['primerNombre'] || '',
      segundoNombre: ev.values['segundoNombre'] || '',
      primerApellido: ev.values['primerApellido'] || '',
      segundoApellido: ev.values['segundoApellido'] || '',
      nombre: fullName || ev.values['nombre'] || '',
      tipoDocumento: ev.values['tipoDocumento'] === 'CE' ? 'CE' : 'DNI',
      documento: ev.values['documento'] || '',
      correo: ev.values['correo'] || '',
      telefono: ev.values['telefono'] || '',
      distrito: ev.values['distrito'] || '',
      direccion: ev.values['direccion'] || '',
      profesion: ev.values['profesion'] || '',
      tipoSanguineo: ev.values['tipoSanguineo'] || '',
      perfil: ev.values['perfil'] || 'Cajero / Vendedor de Tienda',
      local: ev.values['local'] || 'Sede Central Miraflores',
      estado: 'ACT',
    });
  }

  protected onSaveBranch(ev: { id?: string; values: Record<string, string> }): void {
    this.salesData.saveBranch({
      idLocal: ev.id ? Number(ev.id) : undefined,
      descLocal: ev.values['descLocal'] || '',
      descAlmacen: ev.values['descAlmacen'] || '',
      direccion: ev.values['direccion'] || '',
      distrito: ev.values['distrito'] || 'Lima',
    });
  }

  protected onSaveCategory(ev: { id?: string; values: Record<string, string> }): void {
    this.salesData.saveCategory({
      idCategoria: ev.id,
      codigo: ev.values['codigo'] || '',
      nombre: ev.values['nombre'] || '',
      categoriaPadre: ev.values['categoriaPadre'] || 'Tecnología',
      marcaPrincipal: ev.values['marcaPrincipal'] || '',
      unidadBase: ev.values['unidadBase'] || 'UND',
      estado: 'ACT',
    });
  }

  protected readonly filteredSchemaTables = computed(() => {
    const domain = this.schemaDomainFilter();
    if (domain === 'ALL') return this.salesData.activeSchemaTables;
    return this.salesData.activeSchemaTables.filter((t) => t.domain === domain);
  });

  protected readonly sortedReceiptsTotal = computed(() =>
    this.sortedReceipts().reduce((sum, rec) => sum + rec.importeTotal, 0),
  );

  protected readonly filteredPurchasesTotal = computed(() =>
    this.salesData.filteredPurchaseOrders().reduce((sum, po) => sum + po.total, 0),
  );

  constructor() {
    this.pageTitle.setTitle('Dashboard de Ventas | JSoft System');
    effect(() => {
      const target = this.initialSection();
      if (target) {
        this.activeSection.set(target);
      }
    });
  }

  protected openNewSale(preselectedProductId?: string): void {
    if (preselectedProductId) {
      this.preselectedProductForSale.set(preselectedProductId);
    }
    this.selectSection('new-sale');
  }

  protected onSaleRegistered(receipt: SalesReceipt): void {
    this.liveAnnouncement.set(
      `Comprobante ${receipt.numeroComprobante} registrado por S/ ${receipt.importeTotal.toFixed(2)}.`,
    );
  }

  protected selectSection(sectionId: DashboardSectionId): void {
    this.activeSection.set(sectionId);
    this.mobileNavOpen.set(false);
    const label =
      this.navGroups.flatMap((g) => g.items).find((n) => n.id === sectionId)?.label ?? sectionId;
    this.liveAnnouncement.set(`Vista cambiada a ${label}`);
  }

  protected toggleDesktopSidebar(): void {
    this.desktopSidebarOpen.update((open) => {
      const next = !open;
      this.liveAnnouncement.set(next ? 'Barra lateral visible' : 'Barra lateral oculta');
      return next;
    });
  }

  protected selectBranch(value: string): void {
    this.salesData.selectedLocalId.set(value === 'all' ? 'all' : Number(value));
  }

  protected selectPeriod(period: PeriodFilter): void {
    this.salesData.selectedPeriod.set(period);
  }

  protected onThemeChange(themeId: string): void {
    this.themeService.setTheme(themeId as ThemeId);
  }

  // Con esta función ordeno la tabla de comprobantes según la columna elegida
  protected sortBy(column: 'numero' | 'cliente' | 'total' | 'pendiente'): void {
    if (this.sortColumn() === column) {
      this.sortDirection.update((d) => (d === 'ascending' ? 'descending' : 'ascending'));
    } else {
      this.sortColumn.set(column);
      this.sortDirection.set(column === 'total' || column === 'pendiente' ? 'descending' : 'ascending');
    }
    const dirLabel = this.sortDirection() === 'ascending' ? 'ascendente' : 'descendente';
    this.liveAnnouncement.set(`Tabla ordenada por ${column} en orden ${dirLabel}`);
  }

  protected openReceiptDetail(receipt: SalesReceipt): void {
    this.selectedReceipt.set(receipt);
    setTimeout(() => this.receiptDialog()?.open(), 0);
  }

  protected readonly sendingSunatId = signal<string | null>(null);

  // Reenvío un comprobante pendiente a SUNAT (vía Web API .NET si está activa) y aviso del resultado
  protected async resendReceiptToSunat(rec: SalesReceipt): Promise<void> {
    if (this.sendingSunatId()) return;
    this.sendingSunatId.set(rec.idComprobante);
    try {
      const updated = await this.salesData.resendToSunat(rec.idComprobante);
      if (updated) {
        this.liveAnnouncement.set(
          `Comprobante ${updated.numeroComprobante}: ${updated.estadoSunat} (${updated.mensajeSunat ?? ''}).`,
        );
      }
    } finally {
      this.sendingSunatId.set(null);
    }
  }

  // Abro el modal para emitir Nota de Crédito o Nota de Débito sobre una factura o boleta
  protected openNoteDialog(rec: SalesReceipt, type: 'NCR' | 'NDB' = 'NCR'): void {
    this.noteOriginReceipt.set(rec);
    this.noteType.set(type);
    this.noteReasonCode.set('01');
    this.noteSustento.set('');
    this.noteFullVoid.set(type === 'NCR');
    this.noteAmount.set(type === 'NCR' ? rec.importeTotal : Number((rec.importeTotal * 0.05).toFixed(2)));
    setTimeout(() => {
      const dlg = this.noteDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected onNoteTypeChange(type: 'NCR' | 'NDB'): void {
    this.noteType.set(type);
    this.noteReasonCode.set('01');
    const origin = this.noteOriginReceipt();
    if (type === 'NCR') {
      this.noteFullVoid.set(true);
      this.noteAmount.set(origin?.importeTotal ?? 0);
    } else {
      this.noteFullVoid.set(false);
      this.noteAmount.set(Number(((origin?.importeTotal ?? 100) * 0.05).toFixed(2)));
    }
  }

  protected closeNoteDialog(): void {
    const dlg = this.noteDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.noteOriginReceipt.set(null);
  }

  protected submitCreditOrDebitNote(event: Event): void {
    event.preventDefault();
    const origin = this.noteOriginReceipt();
    if (!origin) return;

    const reasons = this.noteType() === 'NCR' ? this.creditNoteReasons : this.debitNoteReasons;
    const found = reasons.find((r) => r.code === this.noteReasonCode());
    const desc = found ? found.label.replace(/^\d+\s—\s/, '') : 'Ajuste de comprobante';

    const note = this.salesData.emitCreditOrDebitNote({
      idComprobanteOrigen: origin.idComprobante,
      tipoNota: this.noteType(),
      codigoMotivo: this.noteReasonCode(),
      descripcionMotivo: desc,
      sustento: this.noteSustento(),
      montoAjuste: Number(this.noteAmount()) || 0,
      anularTotal: this.noteType() === 'NCR' && this.noteFullVoid(),
    });

    this.closeNoteDialog();
    if (note) {
      this.liveAnnouncement.set(`${note.tipoDocumentoDesc} ${note.numeroComprobante} emitida y aceptada por SUNAT.`);
      this.openReceiptDetail(note);
    }
  }

  // Abro el modal para enviar Comunicación de Baja (RA) o Resumen Diario (RC) a SUNAT
  protected openVoidDialog(rec: SalesReceipt): void {
    this.voidOriginReceipt.set(rec);
    this.voidReason.set('');
    setTimeout(() => {
      const dlg = this.voidDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeVoidDialog(): void {
    const dlg = this.voidDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.voidOriginReceipt.set(null);
  }

  protected submitVoidCommunication(event: Event): void {
    event.preventDefault();
    const origin = this.voidOriginReceipt();
    if (!origin) return;

    const comm = this.salesData.submitVoidCommunication(origin.idComprobante, this.voidReason());
    this.closeVoidDialog();
    if (comm) {
      this.liveAnnouncement.set(`Comprobante ${comm.numeroComprobante} dado de baja (${comm.identificador}).`);
    }
  }

  // Actualizo un campo del borrador de configuración fiscal del emisor
  protected updateFiscalField<K extends keyof CompanyFiscalConfig>(key: K, value: CompanyFiscalConfig[K]): void {
    this.fiscalDraft.update((prev) => ({ ...prev, [key]: value }));
    this.fiscalSavedNotice.set('');
  }

  protected saveFiscalConfig(event: Event): void {
    event.preventDefault();
    this.salesData.saveCompanyConfig(this.fiscalDraft());
    this.fiscalSavedNotice.set('Configuración fiscal y parámetros SUNAT guardados correctamente.');
    this.liveAnnouncement.set('Configuración fiscal actualizada.');
  }

  protected addDocumentSeries(event: Event): void {
    event.preventDefault();
    const rawCode = this.newSeriesCode().trim().toUpperCase();
    if (!/^[FB][A-Z0-9]{3}$/.test(rawCode)) {
      this.fiscalSavedNotice.set('La serie debe tener 4 caracteres y empezar con F (Factura/Nota) o B (Boleta/Nota).');
      return;
    }
    const branch = this.salesData.branchesList().find((b) => b.idLocal === Number(this.newSeriesLocalId())) ?? this.salesData.branches[0];
    const tipo = this.newSeriesType();
    const codigoSunat: SunatDocumentTypeCode = tipo === 'FAC' ? '01' : tipo === 'BOL' ? '03' : tipo === 'NCR' ? '07' : '08';
    this.salesData.saveDocumentSeries({
      idLocal: branch.idLocal,
      localNombre: branch.descLocal,
      tipoDocumento: tipo,
      codigoSunat,
      serie: rawCode,
      correlativoActual: 0,
      estado: 'ACT',
    });
    this.newSeriesCode.set('');
    this.fiscalSavedNotice.set(`Serie ${rawCode} agregada para ${branch.descLocal}.`);
  }

  protected sunatStatusBadge(status?: SunatStatusCode): string {
    switch (status) {
      case 'PENDIENTE':
      case 'OBSERVADO':
        return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30';
      case 'RECHAZADO':
      case 'ANULADO':
        return 'bg-error-bg text-error border border-error/30';
      default:
        return 'bg-success-bg text-success border border-success/25';
    }
  }

  protected payInstallment(idCuota: string): void {
    this.salesData.registerInstallmentPayment(
      idCuota,
      this.selectedPayMethodId(),
      `OP-${Math.floor(100000 + Math.random() * 899999)}`,
    );
    this.liveAnnouncement.set('Pago registrado en la tabla pago y saldo pendiente actualizado.');
  }

  protected restockFromAlert(idProducto: string, productName: string): void {
    this.salesData.restockProduct(idProducto, 8);
    this.liveAnnouncement.set(`Reposición de 8 unidades registrada en Kardex para ${productName}.`);
  }

  protected isNavItemActive(itemId: DashboardSectionId): boolean {
    const current = this.activeSection();
    if (current === 'new-sale' && itemId === 'invoices') return true;
    return current === itemId;
  }

  protected closeHeaderPopovers(): void {
    const profileEl = this.profilePopoverRef()?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    const alertsEl = this.alertsPopoverRef()?.nativeElement as (HTMLElement & { hidePopover?: () => void }) | undefined;
    try {
      profileEl?.hidePopover?.();
    } catch {
      // Lo ignoro si ya estaba cerrado o el navegador no soporta popover
    }
    try {
      alertsEl?.hidePopover?.();
    } catch {
      // Igual acá, si ya cerró no hago nada
    }
  }

  protected openProfileDialog(): void {
    this.closeHeaderPopovers();
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  protected closeProfileDialog(): void {
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
  }

  protected onProfileDialogBackdropClick(event: MouseEvent): void {
    const dialog = this.profileDialogRef()?.nativeElement;
    if (dialog && event.target === dialog) {
      this.closeProfileDialog();
    }
  }

  protected navigateFromPopover(sectionId: DashboardSectionId): void {
    this.closeHeaderPopovers();
    this.selectSection(sectionId);
  }

  protected signOutToLogin(): void {
    this.closeHeaderPopovers();
    this.authService.signOut();
    void this.router.navigateByUrl('/');
  }
}
