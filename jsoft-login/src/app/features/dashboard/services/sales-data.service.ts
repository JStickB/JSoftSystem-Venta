import { computed, inject, Injectable, signal } from '@angular/core';
import { SunatApiService } from './sunat-api.service';
import {
  CategoryCatalogRecord,
  CompanyFiscalConfig,
  CreditDebitNotePayload,
  CustomerRecord,
  DailySeriesPoint,
  DeprecatedTableSummary,
  DocumentSeriesRecord,
  InstallmentRecord,
  KardexMovement,
  OfferRecord,
  PaymentMethodInfo,
  PaymentTransaction,
  PeriodFilter,
  ProductInventoryItem,
  PurchaseOrderRecord,
  ReceiptLineItem,
  RegisterSalePayload,
  SalesReceipt,
  SchemaTableSummary,
  StoreBranch,
  SunatDocumentTypeCode,
  SunatVoidCommunication,
  SupplierRecord,
  SystemUserRecord,
} from '../models/sales-schema.model';

const INITIAL_CUSTOMERS: readonly CustomerRecord[] = [
  {
    idCliente: 'cli-01',
    codigoCliente: 'CLI-2026-001',
    razonSocial: 'Inversiones Andinas S.A.C.',
    tipoDocumento: 'RUC',
    numeroDocumento: '20548912031',
    tipoPersona: 'JUR',
    distrito: 'San Isidro, Lima',
    direccion: 'Calle Las Begonias 475, San Isidro',
    fechaNacimiento: '1988-04-12',
    sexo: 'M',
    profesion: 'Administración de Empresas',
    cargo: 'Gerente de Compras',
    nombreContacto: 'Jorge Salazar',
    correo: 'compras@andinas.pe',
    telefono: '987654321',
    direccionContacto: 'Las Begonias 475, San Isidro',
    estado: 'ACT',
  },
  {
    idCliente: 'cli-02',
    codigoCliente: 'CLI-2026-002',
    primerNombre: 'Valeria',
    segundoNombre: '',
    primerApellido: 'Mendoza',
    segundoApellido: 'Paredes',
    razonSocial: 'Valeria Mendoza Paredes',
    tipoDocumento: 'DNI',
    numeroDocumento: '46819204',
    tipoPersona: 'NAT',
    distrito: 'Miraflores, Lima',
    direccion: 'Calle Berlín 312, Miraflores',
    fechaNacimiento: '1994-09-23',
    sexo: 'F',
    profesion: 'Arquitectura',
    cargo: '',
    nombreContacto: 'Valeria Mendoza',
    correo: 'valeria.mendoza@gmail.com',
    telefono: '991234567',
    direccionContacto: 'Calle Berlín 312, Miraflores',
    estado: 'ACT',
  },
  {
    idCliente: 'cli-03',
    codigoCliente: 'CLI-2026-003',
    razonSocial: 'Clínica San Gabriel E.I.R.L.',
    tipoDocumento: 'RUC',
    numeroDocumento: '20601944218',
    tipoPersona: 'JUR',
    distrito: 'Los Olivos, Lima',
    direccion: 'Av. Universitaria 2140, Los Olivos',
    fechaNacimiento: '1982-11-05',
    sexo: 'F',
    profesion: 'Contabilidad y Finanzas',
    cargo: 'Jefe de Logística',
    nombreContacto: 'Rosa Castillo',
    correo: 'logistica@clinicasangabriel.pe',
    telefono: '945112233',
    direccionContacto: 'Av. Universitaria 2140, Los Olivos',
    estado: 'ACT',
  },
  {
    idCliente: 'cli-04',
    codigoCliente: 'CLI-2026-004',
    razonSocial: 'Distribuidora Sur Logistics S.A.',
    tipoDocumento: 'RUC',
    numeroDocumento: '20451988341',
    tipoPersona: 'JUR',
    distrito: 'Cayma, Arequipa',
    direccion: 'Av. Trinidad Morán 118, Cayma',
    fechaNacimiento: '1985-07-19',
    sexo: 'M',
    profesion: 'Administración de Empresas',
    cargo: 'Jefe de Logística',
    nombreContacto: 'Héctor Zegarra',
    correo: 'finanzas@surlogistics.pe',
    telefono: '954887766',
    direccionContacto: 'Av. Trinidad Morán 118, Cayma',
    estado: 'ACT',
  },
  {
    idCliente: 'cli-05',
    codigoCliente: 'CLI-2026-005',
    primerNombre: 'Carlos',
    segundoNombre: 'Enrique',
    primerApellido: 'Quiroz',
    segundoApellido: 'Navarro',
    razonSocial: 'Carlos Quiroz Navarro',
    tipoDocumento: 'DNI',
    numeroDocumento: '71904412',
    tipoPersona: 'NAT',
    distrito: 'Santiago de Surco, Lima',
    direccion: 'Av. Caminos del Inca 1420, Surco',
    fechaNacimiento: '1996-02-14',
    sexo: 'M',
    profesion: 'Ingeniería de Sistemas',
    cargo: '',
    nombreContacto: 'Carlos Quiroz',
    correo: 'carlos.quiroz@outlook.com',
    telefono: '977334455',
    direccionContacto: 'Av. Caminos del Inca 1420, Surco',
    estado: 'INA',
  },
  {
    idCliente: 'cli-06',
    codigoCliente: 'CLI-2026-006',
    razonSocial: 'Constructora Horizonte S.A.',
    tipoDocumento: 'RUC',
    numeroDocumento: '20118745009',
    tipoPersona: 'JUR',
    distrito: 'San Borja, Lima',
    direccion: 'Av. Aviación 2980, San Borja',
    fechaNacimiento: '1979-06-30',
    sexo: 'M',
    profesion: 'Arquitectura',
    cargo: 'Administrador General',
    nombreContacto: 'Fernando Alarcón',
    correo: 'gerencia@constructorahorizonte.pe',
    telefono: '962001122',
    direccionContacto: 'Av. Aviación 2980, San Borja',
    estado: 'ACT',
  },
];

const INITIAL_SUPPLIERS: readonly SupplierRecord[] = [
  {
    idProveedor: 'prov-01',
    codigoProveedor: 'PRV-2026-001',
    tipoPersona: 'JUR',
    razonSocial: 'TechWholesale Perú S.A.C.',
    tipoDocumento: 'RUC',
    ruc: '20512890334',
    contactoNombre: 'Ricardo Salinas',
    contactoTelefono: '987451203',
    contactoProfesion: 'Administración de Empresas',
    contactoCargo: 'Ejecutivo de Ventas',
    contactoDireccion: 'Av. Rivera Navarrete 510, San Isidro',
    correo: 'ventas@techwholesale.pe',
    direccion: 'Av. Rivera Navarrete 510, San Isidro',
    distrito: 'San Isidro, Lima',
    estado: 'ACT',
  },
  {
    idProveedor: 'prov-02',
    codigoProveedor: 'PRV-2026-002',
    tipoPersona: 'JUR',
    razonSocial: 'Dell Partner Distribution S.A.',
    tipoDocumento: 'RUC',
    ruc: '20499812011',
    contactoNombre: 'Lucía Chávez',
    contactoTelefono: '994120554',
    contactoProfesion: 'Ingeniería de Sistemas',
    contactoCargo: 'Ejecutivo de Ventas',
    contactoDireccion: 'Av. Larco 1301, Miraflores',
    correo: 'canales@dellpartner.pe',
    direccion: 'Av. Larco 1301, Miraflores',
    distrito: 'Miraflores, Lima',
    estado: 'ACT',
  },
  {
    idProveedor: 'prov-03',
    codigoProveedor: 'PRV-2026-003',
    tipoPersona: 'JUR',
    razonSocial: 'Importadora Global Periféricos S.R.L.',
    tipoDocumento: 'RUC',
    ruc: '20603318920',
    contactoNombre: 'Marco Paredes',
    contactoTelefono: '955801239',
    contactoProfesion: 'Administración de Empresas',
    contactoCargo: 'Jefe de Logística',
    contactoDireccion: 'Av. Alfredo Mendiola 1840, Los Olivos',
    correo: 'pedidos@globalperifericos.pe',
    direccion: 'Av. Alfredo Mendiola 1840, Los Olivos',
    distrito: 'Los Olivos, Lima',
    estado: 'ACT',
  },
  {
    idProveedor: 'prov-04',
    codigoProveedor: 'PRV-2026-004',
    tipoPersona: 'JUR',
    razonSocial: 'Epson Mayorista Sur S.A.C.',
    tipoDocumento: 'RUC',
    ruc: '20512904418',
    contactoNombre: 'Fiorella Quispe',
    contactoTelefono: '951223344',
    contactoProfesion: 'Contabilidad y Finanzas',
    contactoCargo: 'Ejecutivo de Ventas',
    contactoDireccion: 'Av. Ejército 520, Cayma',
    correo: 'fquispe@epsonmayorista.pe',
    direccion: 'Av. Ejército 520, Cayma',
    distrito: 'Cayma, Arequipa',
    estado: 'INA',
  },
];

const INITIAL_OFFERS: readonly OfferRecord[] = [
  {
    idOferta: 'ofe-01',
    codigoOferta: 'OFE-2026-001',
    nombreOferta: 'Campaña Corporativa Q4',
    productoCodigo: 'LAP-LEN-T14',
    productoNombre: 'Laptop Lenovo ThinkPad E14 Gen 6',
    porcentajeDescuento: 8,
    cantidadMinima: 2,
    fechaInicio: '2026-11-01',
    fechaFin: '2026-12-31',
    estado: 'ACT',
  },
  {
    idOferta: 'ofe-02',
    codigoOferta: 'OFE-2026-002',
    nombreOferta: 'Bono Proveedor Epson',
    productoCodigo: 'IMP-EPS-L55',
    productoNombre: 'Impresora Multifunción Epson EcoTank L5590',
    porcentajeDescuento: 5,
    cantidadMinima: 1,
    fechaInicio: '2026-11-15',
    fechaFin: '2026-12-28',
    estado: 'ACT',
  },
  {
    idOferta: 'ofe-03',
    codigoOferta: 'OFE-2026-003',
    nombreOferta: 'Liquidación Periféricos Oficina',
    productoCodigo: 'PER-LOG-MX3',
    productoNombre: 'Mouse Inalámbrico Logitech MX Master 3S',
    porcentajeDescuento: 10,
    cantidadMinima: 3,
    fechaInicio: '2026-10-01',
    fechaFin: '2026-11-30',
    estado: 'INA',
  },
];

const INITIAL_USERS: readonly SystemUserRecord[] = [
  {
    idUsuario: 'usr-01',
    codigo: 'ADMIN01',
    primerNombre: 'Carlos',
    segundoNombre: 'Alberto',
    primerApellido: 'Becerra',
    segundoApellido: 'Rojas',
    nombre: 'Carlos Alberto Becerra Rojas',
    tipoDocumento: 'DNI',
    documento: '44112233',
    correo: 'admin@jsoft.pe',
    telefono: '987112233',
    distrito: 'Miraflores, Lima',
    direccion: 'Av. José Pardo 640, Miraflores',
    profesion: 'Ingeniería de Sistemas',
    tipoSanguineo: 'O+',
    perfil: 'Administrador General',
    local: 'Sede Central Miraflores',
    estado: 'ACT',
  },
  {
    idUsuario: 'usr-02',
    codigo: 'VEND04',
    primerNombre: 'Andrea',
    segundoNombre: 'Lucía',
    primerApellido: 'Paredes',
    segundoApellido: 'Quispe',
    nombre: 'Andrea Lucía Paredes Quispe',
    tipoDocumento: 'DNI',
    documento: '47881209',
    correo: 'aparedes@jsoft.pe',
    telefono: '991445566',
    distrito: 'Independencia, Lima',
    direccion: 'Av. Alfredo Mendiola 3698, Independencia',
    profesion: 'Administración de Empresas',
    tipoSanguineo: 'A+',
    perfil: 'Cajero / Vendedor de Tienda',
    local: 'Tienda MegaPlaza Norte',
    estado: 'ACT',
  },
  {
    idUsuario: 'usr-03',
    codigo: 'VEND05',
    primerNombre: 'Diego',
    segundoNombre: 'Martín',
    primerApellido: 'Huamán',
    segundoApellido: 'Torres',
    nombre: 'Diego Martín Huamán Torres',
    tipoDocumento: 'DNI',
    documento: '70239145',
    correo: 'dhuaman@jsoft.pe',
    telefono: '954778899',
    distrito: 'Cayma, Arequipa',
    direccion: 'Av. Ejército 793, Cayma',
    profesion: 'Contabilidad y Finanzas',
    tipoSanguineo: 'O+',
    perfil: 'Cajero / Vendedor de Tienda',
    local: 'Sucursal Arequipa Cayma',
    estado: 'ACT',
  },
  {
    idUsuario: 'usr-04',
    codigo: 'ALM02',
    primerNombre: 'Sofía',
    segundoNombre: 'Milagros',
    primerApellido: 'Castro',
    segundoApellido: 'Vega',
    nombre: 'Sofía Milagros Castro Vega',
    tipoDocumento: 'DNI',
    documento: '71450982',
    correo: 'scastro@jsoft.pe',
    telefono: '982334411',
    distrito: 'Miraflores, Lima',
    direccion: 'Calle Shell 210, Miraflores',
    profesion: 'Administración de Empresas',
    tipoSanguineo: 'B+',
    perfil: 'Jefe de Almacén y Compras',
    local: 'Sede Central Miraflores',
    estado: 'INA',
  },
];

const INITIAL_CATEGORIES: readonly CategoryCatalogRecord[] = [
  {
    idCategoria: 'cat-01',
    codigo: 'CAT-TEC-01',
    nombre: 'Cómputo Empresarial',
    categoriaPadre: 'Tecnología',
    marcaPrincipal: 'Lenovo',
    unidadBase: 'UND',
    estado: 'ACT',
  },
  {
    idCategoria: 'cat-02',
    codigo: 'CAT-TEC-02',
    nombre: 'Monitores',
    categoriaPadre: 'Tecnología',
    marcaPrincipal: 'Dell',
    unidadBase: 'UND',
    estado: 'ACT',
  },
  {
    idCategoria: 'cat-03',
    codigo: 'CAT-RED-01',
    nombre: 'Impresión y POS',
    categoriaPadre: 'Redes y POS',
    marcaPrincipal: 'Epson',
    unidadBase: 'UND',
    estado: 'ACT',
  },
  {
    idCategoria: 'cat-04',
    codigo: 'CAT-MOB-01',
    nombre: 'Sillas Ejecutivas',
    categoriaPadre: 'Mobiliario',
    marcaPrincipal: 'ErgonPro',
    unidadBase: 'UND',
    estado: 'ACT',
  },
  {
    idCategoria: 'cat-05',
    codigo: 'CAT-PER-01',
    nombre: 'Periféricos Inalámbricos',
    categoriaPadre: 'Tecnología',
    marcaPrincipal: 'Logitech',
    unidadBase: 'UND',
    estado: 'ACT',
  },
];

const INITIAL_BRANCHES: readonly StoreBranch[] = [
  {
    idLocal: 1,
    descLocal: 'Sede Central Miraflores',
    distrito: 'Miraflores, Lima',
    direccion: 'Av. José Pardo 640',
    almacenId: 101,
    descAlmacen: 'Almacén Central Lima',
  },
  {
    idLocal: 2,
    descLocal: 'Tienda MegaPlaza Norte',
    distrito: 'Independencia, Lima',
    direccion: 'Av. Alfredo Mendiola 3698',
    almacenId: 102,
    descAlmacen: 'Almacén Norte',
  },
  {
    idLocal: 3,
    descLocal: 'Sucursal Arequipa Cayma',
    distrito: 'Cayma, Arequipa',
    direccion: 'Av. Ejército 793',
    almacenId: 103,
    descAlmacen: 'Almacén Sur',
  },
];

const INITIAL_PAYMENT_METHODS: readonly PaymentMethodInfo[] = [
  { idMediPago: 1, descMedioPago: 'Yape / Plin QR', hasQr: true, isDefault: true },
  { idMediPago: 2, descMedioPago: 'Transferencia Bancaria', hasQr: false, isDefault: false },
  { idMediPago: 3, descMedioPago: 'Tarjeta POS Visa/MC', hasQr: false, isDefault: false },
  { idMediPago: 4, descMedioPago: 'Efectivo Caja', hasQr: false, isDefault: false },
];

const INITIAL_PRODUCTS: readonly ProductInventoryItem[] = [
  {
    idProducto: 'prod-001',
    codigoProducto: 'LAP-LEN-T14',
    codigoBarra: '7751200011042',
    codigoExterno: 'LEN-E14G6',
    descProducto: 'Laptop Lenovo ThinkPad E14 Gen 6',
    categoriaPadre: 'Tecnología',
    categoriaHija: 'Cómputo Empresarial',
    marca: 'Lenovo',
    unidadMedida: 'UND',
    tallaOEspecificacion: '14" / 16GB',
    color: 'Negro Grafito',
    precioVenta: 3490.0,
    precioCosto: 2740.0,
    idLocal: 1,
    idAlmacen: 101,
    stockActual: 4,
    stockMinimo: 6,
    ofertaActiva: 'Campaña Corporativa Q4',
    porcentajeOferta: 8,
  },
  {
    idProducto: 'prod-002',
    codigoProducto: 'MON-DEL-27Q',
    codigoBarra: '7751200011097',
    codigoExterno: 'DEL-U27Q',
    descProducto: 'Monitor Dell UltraSharp 27" QHD',
    categoriaPadre: 'Tecnología',
    categoriaHija: 'Monitores',
    marca: 'Dell',
    unidadMedida: 'UND',
    tallaOEspecificacion: '27 pulgadas',
    color: 'Plata / Negro',
    precioVenta: 1680.0,
    precioCosto: 1290.0,
    idLocal: 1,
    idAlmacen: 101,
    stockActual: 14,
    stockMinimo: 5,
  },
  {
    idProducto: 'prod-003',
    codigoProducto: 'IMP-EPS-L55',
    codigoBarra: '7751200011189',
    codigoExterno: 'EPS-L5590',
    descProducto: 'Impresora Multifunción Epson EcoTank L5590',
    categoriaPadre: 'Redes y POS',
    categoriaHija: 'Impresión y POS',
    marca: 'Epson',
    unidadMedida: 'UND',
    tallaOEspecificacion: 'Wi-Fi / ADF',
    color: 'Negro',
    precioVenta: 1120.0,
    precioCosto: 860.0,
    idLocal: 2,
    idAlmacen: 102,
    stockActual: 3,
    stockMinimo: 5,
    ofertaActiva: 'Bono Proveedor Epson',
    porcentajeOferta: 5,
  },
  {
    idProducto: 'prod-004',
    codigoProducto: 'SIL-ERG-PRO',
    codigoBarra: '7751200011226',
    codigoExterno: 'ERG-PRO1',
    descProducto: 'Silla Ergonómica ErgonPro Mesh Lumbar',
    categoriaPadre: 'Mobiliario',
    categoriaHija: 'Sillas Ejecutivas',
    marca: 'ErgonPro',
    unidadMedida: 'UND',
    tallaOEspecificacion: 'Estándar',
    color: 'Azul Cobalto',
    precioVenta: 790.0,
    precioCosto: 510.0,
    idLocal: 1,
    idAlmacen: 101,
    stockActual: 19,
    stockMinimo: 8,
  },
  {
    idProducto: 'prod-005',
    codigoProducto: 'PER-LOG-MX3',
    codigoBarra: '7751200011349',
    codigoExterno: 'LOG-MX3S',
    descProducto: 'Mouse Inalámbrico Logitech MX Master 3S',
    categoriaPadre: 'Tecnología',
    categoriaHija: 'Periféricos',
    marca: 'Logitech',
    unidadMedida: 'UND',
    tallaOEspecificacion: '8000 DPI',
    color: 'Grafito',
    precioVenta: 429.0,
    precioCosto: 305.0,
    idLocal: 2,
    idAlmacen: 102,
    stockActual: 2,
    stockMinimo: 10,
  },
  {
    idProducto: 'prod-006',
    codigoProducto: 'POS-TER-80M',
    codigoBarra: '7751200011479',
    codigoExterno: 'EPS-TM80',
    descProducto: 'Impresora Térmica POS 80mm USB + Red',
    categoriaPadre: 'Redes y POS',
    categoriaHija: 'Puntos de Venta',
    marca: 'Epson',
    unidadMedida: 'UND',
    tallaOEspecificacion: '80 mm',
    color: 'Negro Mate',
    precioVenta: 640.0,
    precioCosto: 445.0,
    idLocal: 3,
    idAlmacen: 103,
    stockActual: 5,
    stockMinimo: 6,
  },
  {
    idProducto: 'prod-007',
    codigoProducto: 'RED-TPL-AX5',
    codigoBarra: '7751200011585',
    codigoExterno: 'TPL-AX30',
    descProducto: 'Router Empresarial TP-Link Omada Wi-Fi 6',
    categoriaPadre: 'Redes y POS',
    categoriaHija: 'Conectividad',
    marca: 'TP-Link',
    unidadMedida: 'CJA',
    tallaOEspecificacion: 'AX3000',
    color: 'Blanco',
    precioVenta: 560.0,
    precioCosto: 400.0,
    idLocal: 3,
    idAlmacen: 103,
    stockActual: 12,
    stockMinimo: 4,
  },
];

const INITIAL_RECEIPTS: readonly SalesReceipt[] = [
  {
    idComprobante: 'comp-2026-0841',
    tipoDocumento: 'FAC',
    tipoDocumentoDesc: 'Factura Electrónica',
    numeroComprobante: 'F001-000841',
    idCliente: 'cli-01',
    clienteNombre: 'Inversiones Andinas S.A.C.',
    clienteDocumento: '20548912031',
    tipoPersona: 'JUR',
    fechaEmision: '2026-12-06',
    horaEmision: '19:42',
    periodBucket: 'today',
    importeSubTotal: 7850.85,
    importeIgv: 1413.15,
    importeTotal: 9264.0,
    idMediPago: 2,
    medioPagoNombre: 'Transferencia Bancaria',
    tipoPago: 'CRE',
    montoInicial: 3264.0,
    importePendiente: 6000.0,
    estado: 'ACT',
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    vendedorCodigo: 'VEND-01',
    detalles: [
      {
        idProducto: 'prod-001',
        codigoProducto: 'LAP-LEN-T14',
        descProducto: 'Laptop Lenovo ThinkPad E14 Gen 6',
        cantidad: 2,
        precioUnitario: 3490.0,
        porcentajeDescuento: 5,
        importeDescuento: 349.0,
        porcentajeDescuentoProveedor: 3,
        importeDescuentoProveedor: 209.4,
        importeDescuentoTotal: 558.4,
        importeFinal: 6421.6,
      },
      {
        idProducto: 'prod-004',
        codigoProducto: 'SIL-ERG-PRO',
        descProducto: 'Silla Ergonómica ErgonPro Mesh Lumbar',
        cantidad: 4,
        precioUnitario: 790.0,
        porcentajeDescuento: 10,
        importeDescuento: 317.6,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 317.6,
        importeFinal: 2842.4,
      },
    ],
  },
  {
    idComprobante: 'comp-2026-0840',
    tipoDocumento: 'BOL',
    tipoDocumentoDesc: 'Boleta de Venta',
    numeroComprobante: 'B001-002319',
    idCliente: 'cli-02',
    clienteNombre: 'Valeria Mendoza Paredes',
    clienteDocumento: '46819204',
    tipoPersona: 'NAT',
    fechaEmision: '2026-12-06',
    horaEmision: '17:15',
    periodBucket: 'today',
    importeSubTotal: 1423.73,
    importeIgv: 256.27,
    importeTotal: 1680.0,
    idMediPago: 1,
    medioPagoNombre: 'Yape / Plin QR',
    tipoPago: 'CON',
    montoInicial: 1680.0,
    importePendiente: 0,
    estado: 'PAG',
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    vendedorCodigo: 'VEND-02',
    detalles: [
      {
        idProducto: 'prod-002',
        codigoProducto: 'MON-DEL-27Q',
        descProducto: 'Monitor Dell UltraSharp 27" QHD',
        cantidad: 1,
        precioUnitario: 1680.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 1680.0,
      },
    ],
  },
  {
    idComprobante: 'comp-2026-0839',
    tipoDocumento: 'FAC',
    tipoDocumentoDesc: 'Factura Electrónica',
    numeroComprobante: 'F002-000514',
    idCliente: 'cli-03',
    clienteNombre: 'Clínica San Gabriel E.I.R.L.',
    clienteDocumento: '20601944218',
    tipoPersona: 'JUR',
    fechaEmision: '2026-12-06',
    horaEmision: '14:08',
    periodBucket: 'today',
    importeSubTotal: 2561.02,
    importeIgv: 460.98,
    importeTotal: 3022.0,
    idMediPago: 3,
    medioPagoNombre: 'Tarjeta POS Visa/MC',
    tipoPago: 'CON',
    montoInicial: 3022.0,
    importePendiente: 0,
    estado: 'PAG',
    idLocal: 2,
    localNombre: 'Tienda MegaPlaza Norte',
    vendedorCodigo: 'VEND-04',
    detalles: [
      {
        idProducto: 'prod-003',
        codigoProducto: 'IMP-EPS-L55',
        descProducto: 'Impresora Multifunción Epson EcoTank L5590',
        cantidad: 2,
        precioUnitario: 1120.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 5,
        importeDescuentoProveedor: 112.0,
        importeDescuentoTotal: 112.0,
        importeFinal: 2128.0,
      },
      {
        idProducto: 'prod-005',
        codigoProducto: 'PER-LOG-MX3',
        descProducto: 'Mouse Inalámbrico Logitech MX Master 3S',
        cantidad: 2,
        precioUnitario: 429.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 858.0,
      },
    ],
  },
  {
    idComprobante: 'comp-2026-0838',
    tipoDocumento: 'FAC',
    tipoDocumentoDesc: 'Factura Electrónica',
    numeroComprobante: 'F003-000192',
    idCliente: 'cli-04',
    clienteNombre: 'Distribuidora Sur Logistics S.A.',
    clienteDocumento: '20451988341',
    tipoPersona: 'JUR',
    fechaEmision: '2026-12-05',
    horaEmision: '16:50',
    periodBucket: 'week',
    importeSubTotal: 3050.85,
    importeIgv: 549.15,
    importeTotal: 3600.0,
    idMediPago: 2,
    medioPagoNombre: 'Transferencia Bancaria',
    tipoPago: 'CRE',
    montoInicial: 1200.0,
    importePendiente: 2400.0,
    estado: 'ACT',
    idLocal: 3,
    localNombre: 'Sucursal Arequipa Cayma',
    vendedorCodigo: 'VEND-05',
    detalles: [
      {
        idProducto: 'prod-006',
        codigoProducto: 'POS-TER-80M',
        descProducto: 'Impresora Térmica POS 80mm USB + Red',
        cantidad: 3,
        precioUnitario: 640.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 1920.0,
      },
      {
        idProducto: 'prod-007',
        codigoProducto: 'RED-TPL-AX5',
        descProducto: 'Router Empresarial TP-Link Omada Wi-Fi 6',
        cantidad: 3,
        precioUnitario: 560.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 1680.0,
      },
    ],
  },
  {
    idComprobante: 'comp-2026-0837',
    tipoDocumento: 'BOL',
    tipoDocumentoDesc: 'Boleta de Venta',
    numeroComprobante: 'B002-001804',
    idCliente: 'cli-05',
    clienteNombre: 'Carlos Quiroz Navarro',
    clienteDocumento: '71904412',
    tipoPersona: 'NAT',
    fechaEmision: '2026-12-04',
    horaEmision: '11:25',
    periodBucket: 'week',
    importeSubTotal: 1032.2,
    importeIgv: 185.8,
    importeTotal: 1218.0,
    idMediPago: 4,
    medioPagoNombre: 'Efectivo Caja',
    tipoPago: 'CON',
    montoInicial: 1218.0,
    importePendiente: 0,
    estado: 'PAG',
    idLocal: 2,
    localNombre: 'Tienda MegaPlaza Norte',
    vendedorCodigo: 'VEND-04',
    detalles: [
      {
        idProducto: 'prod-004',
        codigoProducto: 'SIL-ERG-PRO',
        descProducto: 'Silla Ergonómica ErgonPro Mesh Lumbar',
        cantidad: 1,
        precioUnitario: 790.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 790.0,
      },
      {
        idProducto: 'prod-005',
        codigoProducto: 'PER-LOG-MX3',
        descProducto: 'Mouse Inalámbrico Logitech MX Master 3S',
        cantidad: 1,
        precioUnitario: 429.0,
        porcentajeDescuento: 0,
        importeDescuento: 1.0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 1.0,
        importeFinal: 428.0,
      },
    ],
  },
  {
    idComprobante: 'comp-2026-0825',
    tipoDocumento: 'FAC',
    tipoDocumentoDesc: 'Factura Electrónica',
    numeroComprobante: 'F001-000825',
    idCliente: 'cli-06',
    clienteNombre: 'Constructora Horizonte S.A.',
    clienteDocumento: '20118745009',
    tipoPersona: 'JUR',
    fechaEmision: '2026-11-24',
    horaEmision: '10:15',
    periodBucket: 'month',
    importeSubTotal: 8872.88,
    importeIgv: 1597.12,
    importeTotal: 10470.0,
    idMediPago: 2,
    medioPagoNombre: 'Transferencia Bancaria',
    tipoPago: 'CRE',
    montoInicial: 4470.0,
    importePendiente: 3000.0,
    estado: 'ACT',
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    vendedorCodigo: 'VEND-01',
    detalles: [
      {
        idProducto: 'prod-001',
        codigoProducto: 'LAP-LEN-T14',
        descProducto: 'Laptop Lenovo ThinkPad E14 Gen 6',
        cantidad: 3,
        precioUnitario: 3490.0,
        porcentajeDescuento: 0,
        importeDescuento: 0,
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: 0,
        importeFinal: 10470.0,
      },
    ],
  },
];

const INITIAL_INSTALLMENTS: readonly InstallmentRecord[] = [
  {
    idCuota: 'cuo-01',
    idComprobante: 'comp-2026-0825',
    numeroComprobante: 'F001-000825',
    clienteNombre: 'Constructora Horizonte S.A.',
    numeroCuota: 1,
    importeValorCuota: 3000.0,
    fechaEmision: '2026-11-24',
    fechaVencimiento: '2026-12-01',
    estado: 'VEN',
    mora: 45.0,
  },
  {
    idCuota: 'cuo-02',
    idComprobante: 'comp-2026-0841',
    numeroComprobante: 'F001-000841',
    clienteNombre: 'Inversiones Andinas S.A.C.',
    numeroCuota: 1,
    importeValorCuota: 3000.0,
    fechaEmision: '2026-12-06',
    fechaVencimiento: '2026-12-20',
    estado: 'PEN',
    mora: 0,
  },
  {
    idCuota: 'cuo-03',
    idComprobante: 'comp-2026-0841',
    numeroComprobante: 'F001-000841',
    clienteNombre: 'Inversiones Andinas S.A.C.',
    numeroCuota: 2,
    importeValorCuota: 3000.0,
    fechaEmision: '2026-12-06',
    fechaVencimiento: '2027-01-05',
    estado: 'PEN',
    mora: 0,
  },
  {
    idCuota: 'cuo-04',
    idComprobante: 'comp-2026-0838',
    numeroComprobante: 'F003-000192',
    clienteNombre: 'Distribuidora Sur Logistics S.A.',
    numeroCuota: 1,
    importeValorCuota: 1200.0,
    fechaEmision: '2026-12-05',
    fechaVencimiento: '2026-12-19',
    estado: 'PEN',
    mora: 0,
  },
  {
    idCuota: 'cuo-05',
    idComprobante: 'comp-2026-0838',
    numeroComprobante: 'F003-000192',
    clienteNombre: 'Distribuidora Sur Logistics S.A.',
    numeroCuota: 2,
    importeValorCuota: 1200.0,
    fechaEmision: '2026-12-05',
    fechaVencimiento: '2027-01-04',
    estado: 'PEN',
    mora: 0,
  },
  {
    idCuota: 'cuo-06',
    idComprobante: 'comp-2026-0825',
    numeroComprobante: 'F001-000825',
    clienteNombre: 'Constructora Horizonte S.A.',
    numeroCuota: 0,
    importeValorCuota: 3000.0,
    fechaEmision: '2026-11-24',
    fechaVencimiento: '2026-11-28',
    estado: 'PAG',
    mora: 0,
  },
];

const INITIAL_PAYMENTS: readonly PaymentTransaction[] = [
  {
    idPago: 'pag-901',
    idComprobante: 'comp-2026-0840',
    idCuota: null,
    numeroComprobante: 'B001-002319',
    importePago: 1680.0,
    fechaPago: '2026-12-06 17:15',
    idMediPago: 1,
    medioPagoNombre: 'Yape / Plin QR',
    nroOperacion: 'YP-88349201',
  },
  {
    idPago: 'pag-902',
    idComprobante: 'comp-2026-0839',
    idCuota: null,
    numeroComprobante: 'F002-000514',
    importePago: 3022.0,
    fechaPago: '2026-12-06 14:09',
    idMediPago: 3,
    medioPagoNombre: 'Tarjeta POS Visa/MC',
    nroOperacion: 'POS-441029',
  },
  {
    idPago: 'pag-903',
    idComprobante: 'comp-2026-0841',
    idCuota: null,
    numeroComprobante: 'F001-000841',
    importePago: 3264.0,
    fechaPago: '2026-12-06 19:45',
    idMediPago: 2,
    medioPagoNombre: 'Transferencia Bancaria',
    nroOperacion: 'BCP-193-8829104',
  },
  {
    idPago: 'pag-904',
    idComprobante: 'comp-2026-0825',
    idCuota: 'cuo-06',
    numeroComprobante: 'F001-000825',
    importePago: 3000.0,
    fechaPago: '2026-11-28 11:10',
    idMediPago: 2,
    medioPagoNombre: 'Transferencia Bancaria',
    nroOperacion: 'BBVA-7721903',
  },
];

const INITIAL_KARDEX: readonly KardexMovement[] = [
  {
    idKardex: 512,
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    idProducto: 'prod-001',
    productoDesc: 'Laptop Lenovo ThinkPad E14 Gen 6',
    tipoKardex: 'S',
    motivo: 'Salida por Venta Factura',
    tipoDocumento: 'FAC',
    numeroDocumento: 'F001-000841',
    fechaMovimiento: '2026-12-06 19:42',
    cantidad: 2,
    precioCosto: 2740.0,
    precioTotal: 5480.0,
    existenciaResultante: 4,
  },
  {
    idKardex: 511,
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    idProducto: 'prod-004',
    productoDesc: 'Silla Ergonómica ErgonPro Mesh Lumbar',
    tipoKardex: 'S',
    motivo: 'Salida por Venta Factura',
    tipoDocumento: 'FAC',
    numeroDocumento: 'F001-000841',
    fechaMovimiento: '2026-12-06 19:42',
    cantidad: 4,
    precioCosto: 510.0,
    precioTotal: 2040.0,
    existenciaResultante: 19,
  },
  {
    idKardex: 510,
    idLocal: 2,
    localNombre: 'Tienda MegaPlaza Norte',
    idProducto: 'prod-003',
    productoDesc: 'Impresora Multifunción Epson EcoTank L5590',
    tipoKardex: 'S',
    motivo: 'Salida por Venta Factura',
    tipoDocumento: 'FAC',
    numeroDocumento: 'F002-000514',
    fechaMovimiento: '2026-12-06 14:08',
    cantidad: 2,
    precioCosto: 860.0,
    precioTotal: 1720.0,
    existenciaResultante: 3,
  },
  {
    idKardex: 509,
    idLocal: 1,
    localNombre: 'Sede Central Miraflores',
    idProducto: 'prod-002',
    productoDesc: 'Monitor Dell UltraSharp 27" QHD',
    tipoKardex: 'E',
    motivo: 'Ingreso por Orden de Compra',
    tipoDocumento: 'OC',
    numeroDocumento: 'OC01-000148',
    fechaMovimiento: '2026-12-05 09:30',
    cantidad: 8,
    precioCosto: 1290.0,
    precioTotal: 10320.0,
    existenciaResultante: 15,
  },
  {
    idKardex: 508,
    idLocal: 3,
    localNombre: 'Sucursal Arequipa Cayma',
    idProducto: 'prod-007',
    productoDesc: 'Router Empresarial TP-Link Omada Wi-Fi 6',
    tipoKardex: 'E',
    motivo: 'Ingreso por Orden de Compra',
    tipoDocumento: 'OC',
    numeroDocumento: 'OC03-000042',
    fechaMovimiento: '2026-12-04 16:00',
    cantidad: 10,
    precioCosto: 400.0,
    precioTotal: 4000.0,
    existenciaResultante: 15,
  },
];

const INITIAL_PURCHASE_ORDERS: readonly PurchaseOrderRecord[] = [
  {
    idOrdenCompra: 'oc-149',
    numeroDocumento: 'OC01-000149',
    proveedorNombre: 'TechWholesale Perú S.A.C.',
    proveedorRuc: '20512890334',
    contactoNombre: 'Ricardo Salinas',
    contactoTelefono: '987451203',
    distrito: 'San Isidro, Lima',
    idLocal: 1,
    almacenNombre: 'Almacén Central Lima',
    fechaEmision: '2026-12-06',
    tipoPago: 'Crédito 30 días',
    subTotal: 13932.2,
    igv: 2507.8,
    descuento: 450.0,
    total: 15990.0,
    estado: 'APR',
    itemsCount: 6,
  },
  {
    idOrdenCompra: 'oc-148',
    numeroDocumento: 'OC01-000148',
    proveedorNombre: 'Dell Partner Distribution S.A.',
    proveedorRuc: '20499812011',
    contactoNombre: 'Lucía Chávez',
    contactoTelefono: '994120554',
    distrito: 'Miraflores, Lima',
    idLocal: 1,
    almacenNombre: 'Almacén Central Lima',
    fechaEmision: '2026-12-05',
    tipoPago: 'Transferencia',
    subTotal: 8745.76,
    igv: 1574.24,
    descuento: 0,
    total: 10320.0,
    estado: 'REC',
    itemsCount: 8,
  },
  {
    idOrdenCompra: 'oc-043',
    numeroDocumento: 'OC02-000088',
    proveedorNombre: 'Importadora Global Periféricos S.R.L.',
    proveedorRuc: '20603318920',
    contactoNombre: 'Marco Paredes',
    contactoTelefono: '955801239',
    distrito: 'Los Olivos, Lima',
    idLocal: 2,
    almacenNombre: 'Almacén Norte',
    fechaEmision: '2026-12-06',
    tipoPago: 'Contado',
    subTotal: 4237.29,
    igv: 762.71,
    descuento: 180.0,
    total: 4820.0,
    estado: 'PEN',
    itemsCount: 14,
  },
];

const DAILY_SERIES: readonly DailySeriesPoint[] = [
  { label: 'Lun', fullDate: '30 Nov', ventas: 6420, compras: 3100, comprobantesCount: 9 },
  { label: 'Mar', fullDate: '01 Dic', ventas: 8150, compras: 4200, comprobantesCount: 12 },
  { label: 'Mié', fullDate: '02 Dic', ventas: 7390, compras: 2800, comprobantesCount: 10 },
  { label: 'Jue', fullDate: '03 Dic', ventas: 9840, compras: 5400, comprobantesCount: 15 },
  { label: 'Vie', fullDate: '04 Dic', ventas: 11420, compras: 4000, comprobantesCount: 18 },
  { label: 'Sáb', fullDate: '05 Dic', ventas: 12960, compras: 10320, comprobantesCount: 21 },
  { label: 'Hoy', fullDate: '06 Dic', ventas: 13966, compras: 5200, comprobantesCount: 16 },
];

export const ACTIVE_SCHEMA_TABLES: readonly SchemaTableSummary[] = [
  {
    name: 'comprobante',
    domain: 'Ventas y Facturación',
    role: 'Cabecera de boletas, facturas y notas con cálculo de subtotal, IGV, total, pago inicial y saldo pendiente.',
    keyColumns: ['ID_COMPROBANTE', 'TIPO_DOCUMENTO', 'IMPORTE_TOTAL', 'IMPORTE_PENDIENTE', 'ID_LOCAL'],
    status: 'active',
  },
  {
    name: 'detalle_comprobante',
    domain: 'Ventas y Facturación',
    role: 'Ítems vendidos por comprobante con doble trazabilidad de descuento: tienda y descuento asumido por proveedor.',
    keyColumns: ['ID_COMPROBANTE', 'ID_PRODUCTO', 'IMPORTE_DESCUENTO', 'IMPORTE_DESCUENTO_PROVEEDOR', 'IMPORTE_FINAL'],
    status: 'active',
  },
  {
    name: 'tipo_documento / categoria_documento',
    domain: 'Ventas y Facturación',
    role: 'Series y correlativos automáticos por tipo de documento tributario o identidad.',
    keyColumns: ['TIPO_DOCUMENTO', 'NUMERO_SERIE', 'NUMERO_CORRELATIVO', 'OP_CATEGORIA_DOCUMENTO'],
    status: 'active',
  },
  {
    name: 'moneda / factor_conversion_moneda',
    domain: 'Ventas y Facturación',
    role: 'Soporte multimoneda (PEN/USD) con tasa de cambio configurable.',
    keyColumns: ['CO_MONEDA', 'DESC_SIMBOLO_MONEDA', 'IMPORTE_FACTOR_CONVERSION'],
    status: 'active',
  },
  {
    name: 'cuota / pago',
    domain: 'Cobranza y Pagos',
    role: 'Cronograma de créditos por comprobante, control de mora vencida y registro de abonos con nro. de operación.',
    keyColumns: ['ID_CUOTA', 'FE_VENCIMIENTO', 'MORA', 'IMPORTE_PAGO', 'NRO_OPERACION'],
    status: 'active',
  },
  {
    name: 'medio_pago / tipo_pago',
    domain: 'Cobranza y Pagos',
    role: 'Condición Contado/Crédito y canales de pago incluyendo QR digital (DESC_IMAGEN_QR).',
    keyColumns: ['ID_MEDI_PAGO', 'DESC_IMAGEN_QR', 'CODIGO_TIPO_PAGO'],
    status: 'active',
  },
  {
    name: 'producto / categoria / marca / unidad_medida',
    domain: 'Catálogo e Inventario',
    role: 'Maestro de SKU con código de barras, código externo (CODIGO_EXTERNO_PRODUCTO), categoría jerárquica (ID_CATEGORIA_PADRE), costo y precio de venta.',
    keyColumns: ['ID_PRODUCTO', 'CODIGO_BARRA_PRODUCTO', 'CODIGO_EXTERNO_PRODUCTO', 'IMPORTE_PRECIO_VENTA'],
    status: 'active',
  },
  {
    name: 'oferta / ofertas_productos',
    domain: 'Catálogo e Inventario',
    role: 'Descuentos por volumen y rango de fechas sobre productos del catálogo de ventas.',
    keyColumns: ['ID_OFERTA', 'NUMERO_CANTIDAD_0001', 'NUMERO_PORCENTAJE', 'FE_FINAL'],
    status: 'active',
  },
  {
    name: 'almacen / local_empresa / local_almacen / producto_almacen',
    domain: 'Catálogo e Inventario',
    role: 'Control de existencias por sucursal y almacén con umbral de alerta (STOCK_MINIMO vs STOCK_ACTUAL).',
    keyColumns: ['ID_LOCAL', 'ID_ALMACEN', 'STOCK_ACTUAL', 'STOCK_MINIMO'],
    status: 'active',
  },
  {
    name: 'kardex / motivo_movimiento',
    domain: 'Catálogo e Inventario',
    role: 'Libro histórico valorizado de entradas, salidas y saldo físico por local y documento.',
    keyColumns: ['ID_KARDEX', 'TIPO_KARDEX', 'IMPORTE_PRECIO_COSTO', 'LOCAL_CANTIDAD_EXISTENCIA'],
    status: 'active',
  },
  {
    name: 'proveedor / orden_compra / detalle_orden_compra',
    domain: 'Compras y Proveedores',
    role: 'Proveedor hereda de persona (fk_PROVEEDOR_PERSONA) y abastece almacenes locales con costos, IGV y NOMBRE_CONTACTO.',
    keyColumns: ['ID_PROVEEDOR', 'ID_ORDEN_COMPRA', 'NOMBRE_CONTACTO', 'IMPORTE_TOTAL'],
    status: 'active',
  },
  {
    name: 'persona / tipo_persona / cliente / telefono / compania_telefonia',
    domain: 'Personas y Ubicación',
    role: 'Modelo unificado de persona natural/jurídica para clientes, proveedores y usuarios con DESC_RAZON_SOCIAL y documento único (TIPO_DOCUMENTO + NUMERO_DOCUMENTO).',
    keyColumns: ['ID_PERSONA', 'TIPO_ACTOR', 'DESC_RAZON_SOCIAL', 'TIPO_DOCUMENTO', 'NUMERO_DOCUMENTO'],
    status: 'active',
  },
  {
    name: 'departamento / provincia / distrito / cargo / profesion',
    domain: 'Personas y Ubicación',
    role: 'Ubigeo jerárquico y catálogos laborales para clientes, locales y contactos.',
    keyColumns: ['ID_DEPARTAMENTO', 'ID_PROVINCIA', 'ID_DISTRITO'],
    status: 'active',
  },
  {
    name: 'usuario / perfil / modulo / opcion / operacion / estado',
    domain: 'Seguridad y Auditoría',
    role: 'RBAC completo (Módulo → Opción → Operación → Perfil → Usuario) y auditoría global en todas las tablas.',
    keyColumns: ['ID_USUARIO', 'ID_PERFIL', 'ID_MODULO', 'TI_ESTADO'],
    status: 'active',
  },
];

export const DEPRECATED_SCHEMA_TABLES: readonly DeprecatedTableSummary[] = [
  { name: 'evento', reason: 'Gestión de eventos/agenda ajena al flujo comercial de ventas.' },
  { name: 'evento_turno', reason: 'Capacidad y horarios de turnos vinculados únicamente a eventos.' },
  { name: 'reservacion', reason: 'Reservas por turno y tarifa horaria de atención presencial.' },
  { name: 'reservacion_detalle', reason: 'Detalle de turnos reservados por reservación.' },
  { name: 'usuario_evento', reason: 'Tarifario por turno de usuario asignado a eventos.' },
  { name: 'maid_promocion', reason: 'Asignación de promociones de turnos a personal de atención.' },
  {
    name: 'promocion',
    reason: 'Orientada a paquetes de turnos (NUMERO_TURNOS_MINIMO, IMPORTE_TARIFA_PAQUETE); para ventas se mantiene oferta + ofertas_productos.',
  },
];

const INITIAL_COMPANY_CONFIG: CompanyFiscalConfig = {
  ruc: '20609481235',
  razonSocial: 'JSOFT SYSTEM TECNOLOGÍA S.A.C.',
  nombreComercial: 'JSoft Ventas Perú',
  direccionFiscal: 'Av. José Pardo 640, Int. 402 — Miraflores',
  ubigeo: '150122',
  distrito: 'Miraflores, Lima',
  igvPorcentaje: 18,
  entornoSunat: 'BETA',
  canalEmision: 'PSE',
  proveedorPse: 'Nubefact / OSE Perú (Demo)',
  usuarioSol: 'MODDATOS',
  certificadoVencimiento: '2027-12-31',
};

const INITIAL_DOCUMENT_SERIES: readonly DocumentSeriesRecord[] = [
  { idSerie: 'ser-f001', idLocal: 1, localNombre: 'Sede Central Miraflores', tipoDocumento: 'FAC', codigoSunat: '01', serie: 'F001', correlativoActual: 841, estado: 'ACT' },
  { idSerie: 'ser-b001', idLocal: 1, localNombre: 'Sede Central Miraflores', tipoDocumento: 'BOL', codigoSunat: '03', serie: 'B001', correlativoActual: 2319, estado: 'ACT' },
  { idSerie: 'ser-fc01', idLocal: 1, localNombre: 'Sede Central Miraflores', tipoDocumento: 'NCR', codigoSunat: '07', serie: 'FC01', correlativoActual: 12, estado: 'ACT' },
  { idSerie: 'ser-fd01', idLocal: 1, localNombre: 'Sede Central Miraflores', tipoDocumento: 'NDB', codigoSunat: '08', serie: 'FD01', correlativoActual: 3, estado: 'ACT' },
  { idSerie: 'ser-f002', idLocal: 2, localNombre: 'Tienda MegaPlaza Norte', tipoDocumento: 'FAC', codigoSunat: '01', serie: 'F002', correlativoActual: 514, estado: 'ACT' },
  { idSerie: 'ser-b002', idLocal: 2, localNombre: 'Tienda MegaPlaza Norte', tipoDocumento: 'BOL', codigoSunat: '03', serie: 'B002', correlativoActual: 1804, estado: 'ACT' },
  { idSerie: 'ser-fc02', idLocal: 2, localNombre: 'Tienda MegaPlaza Norte', tipoDocumento: 'NCR', codigoSunat: '07', serie: 'FC02', correlativoActual: 5, estado: 'ACT' },
  { idSerie: 'ser-f003', idLocal: 3, localNombre: 'Sucursal Arequipa Cayma', tipoDocumento: 'FAC', codigoSunat: '01', serie: 'F003', correlativoActual: 192, estado: 'ACT' },
  { idSerie: 'ser-b003', idLocal: 3, localNombre: 'Sucursal Arequipa Cayma', tipoDocumento: 'BOL', codigoSunat: '03', serie: 'B003', correlativoActual: 100, estado: 'ACT' },
];

const INITIAL_SUNAT_COMMUNICATIONS: readonly SunatVoidCommunication[] = [
  {
    idComunicacion: 'com-2026-001',
    tipo: 'RA',
    identificador: 'RA-20261205-001',
    fechaComunicacion: '2026-12-05',
    numeroComprobante: 'F001-000834',
    motivo: 'Error en razón social del cliente antes de envío de mercadería',
    numeroTicket: '1701829340112',
    estado: 'ACEPTADO',
  },
];

// Genero un hash base64 determinístico de prueba para simular el DigestValue del XML firmado
function buildMockSunatHash(seed: string): string {
  let acc = 0;
  for (let i = 0; i < seed.length; i++) {
    acc = (acc * 31 + seed.charCodeAt(i)) % 9999991;
  }
  const hex = acc.toString(16).padStart(8, '0').toUpperCase();
  return `JSOFT${hex}UBL21SUNATPE=`;
}

// Completo los comprobantes iniciales con su estado y metadata SUNAT para la bandeja electrónica
function enrichInitialReceipts(list: readonly SalesReceipt[]): SalesReceipt[] {
  return list.map((rec) => {
    const codigoTipoSunat: SunatDocumentTypeCode =
      rec.tipoDocumento === 'FAC' ? '01' : rec.tipoDocumento === 'BOL' ? '03' : rec.tipoDocumento === 'NCR' ? '07' : '08';
    const isPendingDemo = rec.idComprobante === 'comp-2026-0838';
    return {
      ...rec,
      codigoTipoSunat,
      estadoSunat: isPendingDemo ? 'PENDIENTE' : 'ACEPTADO',
      codigoRespuestaSunat: isPendingDemo ? '' : '0',
      mensajeSunat: isPendingDemo
        ? 'Pendiente de envío a SUNAT/OSE (en cola de transmisión).'
        : `El comprobante ${rec.numeroComprobante} ha sido aceptado por SUNAT.`,
      hashCpe: buildMockSunatHash(rec.numeroComprobante),
    };
  });
}

@Injectable({ providedIn: 'root' })
export class SalesDataService {
  readonly sunatApi = inject(SunatApiService);
  readonly branches = INITIAL_BRANCHES;
  readonly branchesList = signal<StoreBranch[]>(INITIAL_BRANCHES.map((b) => ({ ...b, estado: 'ACT' })));
  readonly paymentMethods = INITIAL_PAYMENT_METHODS;
  readonly dailySeries = signal<DailySeriesPoint[]>([...DAILY_SERIES]);
  readonly activeSchemaTables = ACTIVE_SCHEMA_TABLES;
  readonly deprecatedSchemaTables = DEPRECATED_SCHEMA_TABLES;

  readonly companyConfig = signal<CompanyFiscalConfig>({ ...INITIAL_COMPANY_CONFIG });
  readonly documentSeries = signal<DocumentSeriesRecord[]>([...INITIAL_DOCUMENT_SERIES]);
  readonly sunatCommunications = signal<SunatVoidCommunication[]>([...INITIAL_SUNAT_COMMUNICATIONS]);

  readonly selectedLocalId = signal<number | 'all'>('all');
  readonly selectedPeriod = signal<PeriodFilter>('month');

  readonly customers = signal<CustomerRecord[]>([...INITIAL_CUSTOMERS]);
  readonly suppliers = signal<SupplierRecord[]>([...INITIAL_SUPPLIERS]);
  readonly offers = signal<OfferRecord[]>([...INITIAL_OFFERS]);
  readonly users = signal<SystemUserRecord[]>([...INITIAL_USERS]);
  readonly categories = signal<CategoryCatalogRecord[]>([...INITIAL_CATEGORIES]);
  readonly products = signal<ProductInventoryItem[]>(
    INITIAL_PRODUCTS.map((p) => ({
      ...p,
      estado: 'ACT',
      afectacionIgv: '10',
      codigoUnidadSunat: p.unidadMedida === 'SRV' ? 'ZZ' : 'NIU',
    })),
  );
  readonly receipts = signal<SalesReceipt[]>(enrichInitialReceipts(INITIAL_RECEIPTS));
  readonly installments = signal<InstallmentRecord[]>([...INITIAL_INSTALLMENTS]);
  readonly payments = signal<PaymentTransaction[]>([...INITIAL_PAYMENTS]);
  readonly kardex = signal<KardexMovement[]>([...INITIAL_KARDEX]);
  readonly purchaseOrders = signal<PurchaseOrderRecord[]>([...INITIAL_PURCHASE_ORDERS]);

  readonly filteredReceipts = computed(() => {
    const localId = this.selectedLocalId();
    const period = this.selectedPeriod();

    return this.receipts().filter((receipt) => {
      const matchesLocal = localId === 'all' || receipt.idLocal === localId;
      const matchesPeriod =
        period === 'month' ||
        (period === 'week' && (receipt.periodBucket === 'today' || receipt.periodBucket === 'week')) ||
        (period === 'today' && receipt.periodBucket === 'today');
      return matchesLocal && matchesPeriod;
    });
  });

  readonly filteredProducts = computed(() => {
    const localId = this.selectedLocalId();
    return this.products().filter((p) => localId === 'all' || p.idLocal === localId);
  });

  readonly lowStockProducts = computed(() =>
    this.filteredProducts()
      .filter((p) => p.stockActual <= p.stockMinimo)
      .sort((a, b) => a.stockActual - a.stockMinimo - (b.stockActual - b.stockMinimo)),
  );

  readonly filteredKardex = computed(() => {
    const localId = this.selectedLocalId();
    return this.kardex().filter((k) => localId === 'all' || k.idLocal === localId);
  });

  readonly filteredPurchaseOrders = computed(() => {
    const localId = this.selectedLocalId();
    return this.purchaseOrders().filter((po) => localId === 'all' || po.idLocal === localId);
  });

  // Aquí calculo los totales de ventas, IGV, margen y ticket promedio según el filtro activo
  readonly kpiSummary = computed(() => {
    const list = this.filteredReceipts();
    const productMap = new Map(this.products().map((p) => [p.idProducto, p]));

    let totalVentas = 0;
    let totalIgv = 0;
    let totalPendiente = 0;
    let totalDescuentos = 0;
    let costoEstimado = 0;

    for (const receipt of list) {
      totalVentas += receipt.importeTotal;
      totalIgv += receipt.importeIgv;
      totalPendiente += receipt.importePendiente;
      for (const item of receipt.detalles) {
        totalDescuentos += item.importeDescuentoTotal;
        const prod = productMap.get(item.idProducto);
        if (prod) {
          costoEstimado += prod.precioCosto * item.cantidad;
        }
      }
    }

    const baseSinIgv = list.reduce((sum, r) => sum + r.importeSubTotal, 0);
    const margenBruto = Math.max(0, baseSinIgv - costoEstimado);
    const margenPorcentaje = baseSinIgv > 0 ? Math.round((margenBruto / baseSinIgv) * 1000) / 10 : 0;
    const ticketPromedio = list.length > 0 ? totalVentas / list.length : 0;

    return {
      totalVentas,
      totalIgv,
      totalPendiente,
      totalDescuentos,
      margenBruto,
      margenPorcentaje,
      ticketPromedio,
      comprobantesCount: list.length,
    };
  });

  readonly paymentMethodMix = computed(() => {
    const list = this.filteredReceipts();
    const totals = new Map<string, { label: string; amount: number; count: number }>();

    for (const receipt of list) {
      const current = totals.get(receipt.medioPagoNombre) ?? {
        label: receipt.medioPagoNombre,
        amount: 0,
        count: 0,
      };
      current.amount += receipt.importeTotal;
      current.count += 1;
      totals.set(receipt.medioPagoNombre, current);
    }

    const grandTotal = Array.from(totals.values()).reduce((sum, x) => sum + x.amount, 0) || 1;
    return Array.from(totals.values())
      .map((entry) => ({
        ...entry,
        share: Math.round((entry.amount / grandTotal) * 100),
      }))
      .sort((a, b) => b.amount - a.amount);
  });

  readonly creditHealth = computed(() => {
    const all = this.installments();
    const overdue = all.filter((c) => c.estado === 'VEN');
    const pending = all.filter((c) => c.estado === 'PEN');
    const paid = all.filter((c) => c.estado === 'PAG');

    return {
      overdueCount: overdue.length,
      overdueAmount: overdue.reduce((s, c) => s + c.importeValorCuota + c.mora, 0),
      moraTotal: overdue.reduce((s, c) => s + c.mora, 0),
      pendingCount: pending.length,
      pendingAmount: pending.reduce((s, c) => s + c.importeValorCuota, 0),
      paidCount: paid.length,
    };
  });

  // Con este método cobro una cuota pendiente, actualizo el saldo del comprobante y guardo el pago
  registerInstallmentPayment(idCuota: string, idMediPago: number, nroOperacion: string): void {
    const target = this.installments().find((c) => c.idCuota === idCuota);
    if (!target || target.estado === 'PAG') return;

    const method = this.paymentMethods.find((m) => m.idMediPago === idMediPago) ?? this.paymentMethods[0];
    const paidAmount = target.importeValorCuota + target.mora;

    this.installments.update((items) =>
      items.map((item) =>
        item.idCuota === idCuota ? { ...item, estado: 'PAG', mora: 0 } : item,
      ),
    );

    this.receipts.update((items) =>
      items.map((rec) => {
        if (rec.idComprobante !== target.idComprobante) return rec;
        const nextPending = Math.max(0, Number((rec.importePendiente - target.importeValorCuota).toFixed(2)));
        return {
          ...rec,
          importePendiente: nextPending,
          estado: nextPending === 0 ? 'PAG' : rec.estado,
        };
      }),
    );

    const nowLabel = '2026-12-06 22:05';
    this.payments.update((list) => [
      {
        idPago: `pag-${Date.now()}`,
        idComprobante: target.idComprobante,
        idCuota: target.idCuota,
        numeroComprobante: target.numeroComprobante,
        importePago: paidAmount,
        fechaPago: nowLabel,
        idMediPago: method.idMediPago,
        medioPagoNombre: method.descMedioPago,
        nroOperacion: nroOperacion.trim() || `OP-${Math.floor(100000 + Math.random() * 900000)}`,
      },
      ...list,
    ]);
  }

  // Sumo stock rápido al producto y dejo el ingreso registrado en el kardex
  restockProduct(idProducto: string, qty = 8): void {
    const product = this.products().find((p) => p.idProducto === idProducto);
    if (!product) return;

    const nextStock = product.stockActual + qty;
    this.products.update((items) =>
      items.map((item) =>
        item.idProducto === idProducto ? { ...item, stockActual: nextStock } : item,
      ),
    );

    const branch = this.branches.find((b) => b.idLocal === product.idLocal);
    this.kardex.update((entries) => [
      {
        idKardex: (entries[0]?.idKardex ?? 512) + 1,
        idLocal: product.idLocal,
        localNombre: branch?.descLocal ?? 'Sede Central',
        idProducto: product.idProducto,
        productoDesc: product.descProducto,
        tipoKardex: 'E',
        motivo: 'Reposición Rápida desde Alerta',
        tipoDocumento: 'OC',
        numeroDocumento: `OC0${product.idLocal}-REP`,
        fechaMovimiento: '2026-12-06 22:05',
        cantidad: qty,
        precioCosto: product.precioCosto,
        precioTotal: product.precioCosto * qty,
        existenciaResultante: nextStock,
      },
      ...entries,
    ]);
  }

  // Saco el siguiente correlativo según el tipo de documento y el local
  getNextReceiptNumber(tipoDocumento: 'FAC' | 'BOL', idLocal: number): string {
    const prefix = tipoDocumento === 'FAC' ? `F00${idLocal}` : `B00${idLocal}`;
    let maxCorrelative = tipoDocumento === 'FAC' ? (idLocal === 1 ? 841 : idLocal === 2 ? 514 : 192) : (idLocal === 1 ? 2319 : idLocal === 2 ? 1804 : 100);

    for (const rec of this.receipts()) {
      if (rec.numeroComprobante.startsWith(`${prefix}-`)) {
        const numericPart = Number(rec.numeroComprobante.split('-')[1]);
        if (!Number.isNaN(numericPart) && numericPart > maxCorrelative) {
          maxCorrelative = numericPart;
        }
      }
    }

    return `${prefix}-${String(maxCorrelative + 1).padStart(6, '0')}`;
  }

  // Con esta función registro la venta y actualizo stock, kardex y cuotas
  registerSale(payload: RegisterSalePayload): SalesReceipt {
    const branch = this.branches.find((b) => b.idLocal === payload.idLocal) ?? this.branches[0];
    const method = this.paymentMethods.find((m) => m.idMediPago === payload.idMediPago) ?? this.paymentMethods[0];
    const numeroComprobante = this.getNextReceiptNumber(payload.tipoDocumento, branch.idLocal);
    const idComprobante = `comp-${Date.now()}`;

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const fechaEmision = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const horaEmision = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const fechaHora = `${fechaEmision} ${horaEmision}`;

    const productMap = new Map(this.products().map((p) => [p.idProducto, p]));
    const detalles: ReceiptLineItem[] = [];

    for (const item of payload.items) {
      const prod = productMap.get(item.idProducto);
      if (!prod || item.cantidad <= 0) continue;

      const gross = prod.precioVenta * item.cantidad;
      const pctStore = Math.min(100, Math.max(0, item.porcentajeDescuento));
      const pctProv = Math.min(100 - pctStore, Math.max(0, item.porcentajeDescuentoProveedor));
      const impStore = Number(((gross * pctStore) / 100).toFixed(2));
      const impProv = Number(((gross * pctProv) / 100).toFixed(2));
      const impTotalDesc = Number((impStore + impProv).toFixed(2));
      const impFinal = Math.max(0, Number((gross - impTotalDesc).toFixed(2)));

      detalles.push({
        idProducto: prod.idProducto,
        codigoProducto: prod.codigoProducto,
        descProducto: prod.descProducto,
        cantidad: item.cantidad,
        precioUnitario: prod.precioVenta,
        porcentajeDescuento: pctStore,
        importeDescuento: impStore,
        porcentajeDescuentoProveedor: pctProv,
        importeDescuentoProveedor: impProv,
        importeDescuentoTotal: impTotalDesc,
        importeFinal: impFinal,
      });
    }

    const importeTotal = Number(detalles.reduce((sum, d) => sum + d.importeFinal, 0).toFixed(2));
    const importeSubTotal = Number((importeTotal / 1.18).toFixed(2));
    const importeIgv = Number((importeTotal - importeSubTotal).toFixed(2));

    const isCredit = payload.tipoPago === 'CRE';
    const montoInicial = isCredit
      ? Math.min(importeTotal, Math.max(0, Number(payload.montoInicial.toFixed(2))))
      : importeTotal;
    const importePendiente = isCredit
      ? Math.max(0, Number((importeTotal - montoInicial).toFixed(2)))
      : 0;

    // Si registran un cliente nuevo desde la venta, lo agrego primero al padrón
    let resolvedClientId = payload.idCliente;
    if (resolvedClientId === 'new') {
      resolvedClientId = `cli-${Date.now()}`;
      this.customers.update((list) => [
        {
          idCliente: resolvedClientId,
          codigoCliente: `CLI-2026-${String(list.length + 1).padStart(3, '0')}`,
          razonSocial: payload.clienteNombre.trim(),
          tipoDocumento: payload.tipoPersona === 'JUR' ? 'RUC' : 'DNI',
          numeroDocumento: payload.clienteDocumento.trim(),
          tipoPersona: payload.tipoPersona,
          distrito: branch.distrito,
          direccion: branch.direccion,
          nombreContacto: payload.clienteNombre.trim(),
          correo: '',
          estado: 'ACT',
        },
        ...list,
      ]);
    }

    const codigoTipoSunat: SunatDocumentTypeCode = payload.tipoDocumento === 'FAC' ? '01' : '03';
    const useRealApi = this.sunatApi.apiOnline();
    const receipt: SalesReceipt = {
      idComprobante,
      tipoDocumento: payload.tipoDocumento,
      tipoDocumentoDesc: payload.tipoDocumento === 'FAC' ? 'Factura Electrónica' : 'Boleta de Venta',
      numeroComprobante,
      idCliente: resolvedClientId,
      clienteNombre: payload.clienteNombre.trim(),
      clienteDocumento: payload.clienteDocumento.trim(),
      tipoPersona: payload.tipoPersona,
      fechaEmision,
      horaEmision,
      periodBucket: 'today',
      importeSubTotal,
      importeIgv,
      importeTotal,
      idMediPago: method.idMediPago,
      medioPagoNombre: method.descMedioPago,
      tipoPago: payload.tipoPago,
      montoInicial,
      importePendiente,
      estado: importePendiente === 0 ? 'PAG' : 'ACT',
      idLocal: branch.idLocal,
      localNombre: branch.descLocal,
      vendedorCodigo: payload.vendedorCodigo || 'ADMIN-01',
      detalles,
      codigoTipoSunat,
      estadoSunat: useRealApi ? 'PENDIENTE' : 'ACEPTADO',
      codigoRespuestaSunat: useRealApi ? '' : '0',
      mensajeSunat: useRealApi
        ? 'Firmando XML UBL 2.1 y enviando en vivo a SUNAT BETA vía API .NET…'
        : `El comprobante ${numeroComprobante} ha sido aceptado por SUNAT (${this.companyConfig().entornoSunat}).`,
      hashCpe: buildMockSunatHash(numeroComprobante),
    };

    this.receipts.update((list) => [receipt, ...list]);
    this.syncSeriesCorrelative(numeroComprobante);

    // Si la Web API .NET está encendida en localhost:5080, disparo el envío real a SUNAT BETA
    if (useRealApi) {
      void this.resendToSunat(receipt.idComprobante);
    }

    // Descuento el stock vendido y preparo las salidas para el kardex
    const soldQtyMap = new Map<string, number>();
    for (const d of detalles) {
      soldQtyMap.set(d.idProducto, (soldQtyMap.get(d.idProducto) ?? 0) + d.cantidad);
    }

    const resultingStockMap = new Map<string, number>();
    this.products.update((items) =>
      items.map((item) => {
        const sold = soldQtyMap.get(item.idProducto);
        if (!sold) return item;
        const nextStock = Math.max(0, item.stockActual - sold);
        resultingStockMap.set(item.idProducto, nextStock);
        return { ...item, stockActual: nextStock };
      }),
    );

    const newKardexRows: KardexMovement[] = [];
    let nextKardexId = (this.kardex()[0]?.idKardex ?? 512) + 1;
    for (const d of detalles) {
      const prod = productMap.get(d.idProducto);
      const cost = prod?.precioCosto ?? 0;
      newKardexRows.push({
        idKardex: nextKardexId++,
        idLocal: branch.idLocal,
        localNombre: branch.descLocal,
        idProducto: d.idProducto,
        productoDesc: d.descProducto,
        tipoKardex: 'S',
        motivo: `Salida por Venta ${receipt.tipoDocumentoDesc}`,
        tipoDocumento: receipt.tipoDocumento,
        numeroDocumento: receipt.numeroComprobante,
        fechaMovimiento: fechaHora,
        cantidad: d.cantidad,
        precioCosto: cost,
        precioTotal: Number((cost * d.cantidad).toFixed(2)),
        existenciaResultante: resultingStockMap.get(d.idProducto) ?? 0,
      });
    }
    if (newKardexRows.length > 0) {
      this.kardex.update((entries) => [...newKardexRows.reverse(), ...entries]);
    }

    // Registro el pago inmediato (al contado o la inicial del crédito, por eso idCuota va en null)
    if (montoInicial > 0) {
      const defaultOpPrefix = method.idMediPago === 1 ? 'YP' : method.idMediPago === 2 ? 'TRF' : method.idMediPago === 3 ? 'POS' : 'CAJ';
      const opCode = payload.nroOperacion.trim() || `${defaultOpPrefix}-${Math.floor(100000 + Math.random() * 899999)}`;
      this.payments.update((list) => [
        {
          idPago: `pag-${Date.now()}`,
          idComprobante,
          idCuota: null,
          numeroComprobante,
          importePago: montoInicial,
          fechaPago: fechaHora,
          idMediPago: method.idMediPago,
          medioPagoNombre: method.descMedioPago,
          nroOperacion: opCode,
        },
        ...list,
      ]);
    }

    // Si la venta es al crédito y queda saldo, genero las cuotas con sus fechas de vencimiento
    if (isCredit && importePendiente > 0) {
      const count = Math.max(1, Math.min(12, Math.round(payload.numeroCuotas || 1)));
      const intervalDays = Math.max(7, Math.round(payload.diasEntreCuotas || 30));
      const baseQuota = Math.floor((importePendiente / count) * 100) / 100;
      const generated: InstallmentRecord[] = [];

      for (let i = 1; i <= count; i++) {
        const isLast = i === count;
        const quotaAmount = isLast
          ? Number((importePendiente - baseQuota * (count - 1)).toFixed(2))
          : baseQuota;
        const dueDate = new Date(now.getTime() + i * intervalDays * 86400000);
        const dueLabel = `${dueDate.getFullYear()}-${pad2(dueDate.getMonth() + 1)}-${pad2(dueDate.getDate())}`;

        generated.push({
          idCuota: `cuo-${Date.now()}-${i}`,
          idComprobante,
          numeroComprobante,
          clienteNombre: receipt.clienteNombre,
          numeroCuota: i,
          importeValorCuota: quotaAmount,
          fechaEmision,
          fechaVencimiento: dueLabel,
          estado: 'PEN',
          mora: 0,
        });
      }

      this.installments.update((list) => [...generated, ...list]);
    }

    // Sumo la venta al día de hoy para que el gráfico se actualice al momento
    this.dailySeries.update((series) =>
      series.map((pt, idx) =>
        idx === series.length - 1
          ? {
              ...pt,
              ventas: Number((pt.ventas + importeTotal).toFixed(2)),
              comprobantesCount: pt.comprobantesCount + 1,
            }
          : pt,
      ),
    );

    return receipt;
  }

  // Mantenimientos de las tablas maestras
  saveCustomer(record: Omit<CustomerRecord, 'idCliente'> & { idCliente?: string }): void {
    if (record.idCliente) {
      this.customers.update((list) =>
        list.map((c) => (c.idCliente === record.idCliente ? { ...c, ...record } : c)),
      );
      return;
    }
    const nextNum = String(this.customers().length + 1).padStart(3, '0');
    this.customers.update((list) => [
      {
        ...record,
        idCliente: `cli-${Date.now()}`,
        codigoCliente: record.codigoCliente || `CLI-2026-${nextNum}`,
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleCustomerStatus(idCliente: string): void {
    this.customers.update((list) =>
      list.map((c) => (c.idCliente === idCliente ? { ...c, estado: c.estado === 'INA' ? 'ACT' : 'INA' } : c)),
    );
  }

  deleteCustomer(idCliente: string): void {
    this.customers.update((list) => list.filter((c) => c.idCliente !== idCliente));
  }

  saveProduct(record: Partial<ProductInventoryItem> & { descProducto: string; codigoProducto: string }): void {
    if (record.idProducto) {
      this.products.update((list) =>
        list.map((p) => (p.idProducto === record.idProducto ? { ...p, ...record } : p)),
      );
      return;
    }
    const branch = this.branchesList()[0] ?? this.branches[0];
    this.products.update((list) => [
      {
        idProducto: `prod-${Date.now()}`,
        codigoProducto: record.codigoProducto,
        codigoBarra: record.codigoBarra || `7751200${Math.floor(100000 + Math.random() * 899999)}`,
        codigoExterno: record.codigoExterno || '',
        descProducto: record.descProducto,
        categoriaPadre: record.categoriaPadre || 'Tecnología',
        categoriaHija: record.categoriaHija || 'General',
        marca: record.marca || 'Genérico',
        unidadMedida: record.unidadMedida || 'UND',
        codigoUnidadSunat: record.codigoUnidadSunat || 'NIU',
        afectacionIgv: record.afectacionIgv || '10',
        tallaOEspecificacion: record.tallaOEspecificacion || 'Estándar',
        color: record.color || 'Negro',
        precioVenta: Number(record.precioVenta ?? 0),
        precioCosto: Number(record.precioCosto ?? 0),
        idLocal: Number(record.idLocal ?? branch.idLocal),
        idAlmacen: Number(record.idAlmacen ?? branch.almacenId),
        stockActual: Number(record.stockActual ?? 0),
        stockMinimo: Number(record.stockMinimo ?? 5),
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleProductStatus(idProducto: string): void {
    this.products.update((list) =>
      list.map((p) => (p.idProducto === idProducto ? { ...p, estado: p.estado === 'INA' ? 'ACT' : 'INA' } : p)),
    );
  }

  deleteProduct(idProducto: string): void {
    this.products.update((list) => list.filter((p) => p.idProducto !== idProducto));
  }

  saveSupplier(record: Omit<SupplierRecord, 'idProveedor'> & { idProveedor?: string }): void {
    if (record.idProveedor) {
      this.suppliers.update((list) =>
        list.map((s) => (s.idProveedor === record.idProveedor ? { ...s, ...record } : s)),
      );
      return;
    }
    const nextNum = String(this.suppliers().length + 1).padStart(3, '0');
    this.suppliers.update((list) => [
      {
        ...record,
        idProveedor: `prov-${Date.now()}`,
        codigoProveedor: record.codigoProveedor || `PRV-2026-${nextNum}`,
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleSupplierStatus(idProveedor: string): void {
    this.suppliers.update((list) =>
      list.map((s) => (s.idProveedor === idProveedor ? { ...s, estado: s.estado === 'INA' ? 'ACT' : 'INA' } : s)),
    );
  }

  deleteSupplier(idProveedor: string): void {
    this.suppliers.update((list) => list.filter((s) => s.idProveedor !== idProveedor));
  }

  saveOffer(record: Omit<OfferRecord, 'idOferta'> & { idOferta?: string }): void {
    if (record.idOferta) {
      this.offers.update((list) =>
        list.map((o) => (o.idOferta === record.idOferta ? { ...o, ...record } : o)),
      );
      return;
    }
    const nextNum = String(this.offers().length + 1).padStart(3, '0');
    this.offers.update((list) => [
      {
        ...record,
        idOferta: `ofe-${Date.now()}`,
        codigoOferta: record.codigoOferta || `OFE-2026-${nextNum}`,
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleOfferStatus(idOferta: string): void {
    this.offers.update((list) =>
      list.map((o) => (o.idOferta === idOferta ? { ...o, estado: o.estado === 'INA' ? 'ACT' : 'INA' } : o)),
    );
  }

  deleteOffer(idOferta: string): void {
    this.offers.update((list) => list.filter((o) => o.idOferta !== idOferta));
  }

  saveUser(record: Omit<SystemUserRecord, 'idUsuario'> & { idUsuario?: string }): void {
    if (record.idUsuario) {
      this.users.update((list) =>
        list.map((u) => (u.idUsuario === record.idUsuario ? { ...u, ...record } : u)),
      );
      return;
    }
    const nextNum = String(this.users().length + 1).padStart(2, '0');
    this.users.update((list) => [
      {
        ...record,
        idUsuario: `usr-${Date.now()}`,
        codigo: record.codigo || `USR${nextNum}`,
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleUserStatus(idUsuario: string): void {
    this.users.update((list) =>
      list.map((u) => (u.idUsuario === idUsuario ? { ...u, estado: u.estado === 'INA' ? 'ACT' : 'INA' } : u)),
    );
  }

  deleteUser(idUsuario: string): void {
    this.users.update((list) => list.filter((u) => u.idUsuario !== idUsuario));
  }

  saveBranch(record: Partial<StoreBranch> & { descLocal: string; descAlmacen: string }): void {
    if (record.idLocal) {
      this.branchesList.update((list) =>
        list.map((b) => (b.idLocal === record.idLocal ? { ...b, ...record } : b)),
      );
      return;
    }
    const nextId = Math.max(...this.branchesList().map((b) => b.idLocal), 0) + 1;
    this.branchesList.update((list) => [
      ...list,
      {
        idLocal: nextId,
        descLocal: record.descLocal,
        distrito: record.distrito || 'Lima',
        direccion: record.direccion || 'Sin dirección',
        almacenId: 100 + nextId,
        descAlmacen: record.descAlmacen,
        estado: record.estado ?? 'ACT',
      },
    ]);
  }

  toggleBranchStatus(idLocal: number): void {
    this.branchesList.update((list) =>
      list.map((b) => (b.idLocal === idLocal ? { ...b, estado: b.estado === 'INA' ? 'ACT' : 'INA' } : b)),
    );
  }

  deleteBranch(idLocal: number): void {
    this.branchesList.update((list) => list.filter((b) => b.idLocal !== idLocal));
  }

  saveCategory(record: Omit<CategoryCatalogRecord, 'idCategoria'> & { idCategoria?: string }): void {
    if (record.idCategoria) {
      this.categories.update((list) =>
        list.map((c) => (c.idCategoria === record.idCategoria ? { ...c, ...record } : c)),
      );
      return;
    }
    const nextNum = String(this.categories().length + 1).padStart(2, '0');
    this.categories.update((list) => [
      {
        ...record,
        idCategoria: `cat-${Date.now()}`,
        codigo: record.codigo || `CAT-0${nextNum}`,
        estado: record.estado ?? 'ACT',
      },
      ...list,
    ]);
  }

  toggleCategoryStatus(idCategoria: string): void {
    this.categories.update((list) =>
      list.map((c) => (c.idCategoria === idCategoria ? { ...c, estado: c.estado === 'INA' ? 'ACT' : 'INA' } : c)),
    );
  }

  deleteCategory(idCategoria: string): void {
    this.categories.update((list) => list.filter((c) => c.idCategoria !== idCategoria));
  }

  // Con esta función actualizo el correlativo de la serie cuando se emite un nuevo comprobante
  private syncSeriesCorrelative(numeroComprobante: string): void {
    const [serie, corrStr] = numeroComprobante.split('-');
    const corrNum = Number(corrStr);
    if (!serie || Number.isNaN(corrNum)) return;
    this.documentSeries.update((list) =>
      list.map((s) => (s.serie === serie ? { ...s, correlativoActual: Math.max(s.correlativoActual, corrNum) } : s)),
    );
  }

  // Guardo los datos fiscales de la empresa emisora (RUC, Ubigeo, entorno SUNAT)
  saveCompanyConfig(config: CompanyFiscalConfig): void {
    this.companyConfig.set({ ...config });
  }

  // Creo o edito una serie tributaria por sucursal
  saveDocumentSeries(record: Omit<DocumentSeriesRecord, 'idSerie'> & { idSerie?: string }): void {
    if (record.idSerie) {
      this.documentSeries.update((list) =>
        list.map((s) => (s.idSerie === record.idSerie ? { ...s, ...record } : s)),
      );
      return;
    }
    this.documentSeries.update((list) => [
      ...list,
      {
        ...record,
        idSerie: `ser-${Date.now()}`,
      },
    ]);
  }

  toggleDocumentSeriesStatus(idSerie: string): void {
    this.documentSeries.update((list) =>
      list.map((s) => (s.idSerie === idSerie ? { ...s, estado: s.estado === 'INA' ? 'ACT' : 'INA' } : s)),
    );
  }

  // Reenvío un comprobante a SUNAT BETA usando la Web API .NET (si está activa) o simulación local
  async resendToSunat(idComprobante: string): Promise<SalesReceipt | null> {
    const target = this.receipts().find((r) => r.idComprobante === idComprobante);
    if (!target) return null;

    const apiResponse = await this.sunatApi.emitirComprobante(target, this.companyConfig());

    let updated: SalesReceipt | null = null;
    this.receipts.update((list) =>
      list.map((rec) => {
        if (rec.idComprobante !== idComprobante) return rec;
        if (apiResponse) {
          updated = {
            ...rec,
            estadoSunat: apiResponse.exito ? 'ACEPTADO' : 'RECHAZADO',
            codigoRespuestaSunat: apiResponse.codigoRespuestaSunat,
            mensajeSunat: apiResponse.mensajeSunat,
            hashCpe: apiResponse.codigoHashSunat || rec.hashCpe,
            urlXmlReal: `${this.sunatApi.apiBaseUrl}${apiResponse.urlDescargaXml}`,
            urlCdrReal: apiResponse.urlDescargaCdr
              ? `${this.sunatApi.apiBaseUrl}${apiResponse.urlDescargaCdr}`
              : undefined,
            enviadoPorApiReal: true,
          };
          return updated;
        }
        updated = {
          ...rec,
          estadoSunat: 'ACEPTADO',
          codigoRespuestaSunat: '0',
          mensajeSunat: `El comprobante ${rec.numeroComprobante} ha sido aceptado por SUNAT (${this.companyConfig().entornoSunat}).`,
          hashCpe: rec.hashCpe || buildMockSunatHash(rec.numeroComprobante),
        };
        return updated;
      }),
    );
    return updated;
  }

  // Emito una Nota de Crédito (07) o Nota de Débito (08) vinculada a una factura o boleta
  emitCreditOrDebitNote(payload: CreditDebitNotePayload): SalesReceipt | null {
    const origin = this.receipts().find((r) => r.idComprobante === payload.idComprobanteOrigen);
    if (!origin) return null;

    const isCreditNote = payload.tipoNota === 'NCR';
    const isOriginInvoice = origin.tipoDocumento === 'FAC';
    const seriePrefix = isOriginInvoice
      ? isCreditNote
        ? `FC0${origin.idLocal}`
        : `FD0${origin.idLocal}`
      : isCreditNote
        ? `BC0${origin.idLocal}`
        : `BD0${origin.idLocal}`;

    // Busco el último correlativo de esa serie de nota
    const existingSeries = this.documentSeries().find((s) => s.serie === seriePrefix);
    let maxCorr = existingSeries?.correlativoActual ?? 0;
    for (const r of this.receipts()) {
      if (r.numeroComprobante.startsWith(`${seriePrefix}-`)) {
        const n = Number(r.numeroComprobante.split('-')[1]);
        if (!Number.isNaN(n) && n > maxCorr) maxCorr = n;
      }
    }
    const numeroNota = `${seriePrefix}-${String(maxCorr + 1).padStart(6, '0')}`;

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const fechaEmision = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const horaEmision = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;

    const rawAmount = payload.anularTotal ? origin.importeTotal : Math.max(0.01, Number(payload.montoAjuste) || 0);
    const importeTotal = Number(rawAmount.toFixed(2));
    const importeSubTotal = Number((importeTotal / 1.18).toFixed(2));
    const importeIgv = Number((importeTotal - importeSubTotal).toFixed(2));

    const noteDetails: ReceiptLineItem[] = payload.anularTotal
      ? origin.detalles.map((d) => ({ ...d }))
      : [
          {
            idProducto: `nota-${Date.now()}`,
            codigoProducto: isCreditNote ? `NC-${payload.codigoMotivo}` : `ND-${payload.codigoMotivo}`,
            descProducto: `${payload.descripcionMotivo}: ${payload.sustento.trim() || origin.numeroComprobante}`,
            cantidad: 1,
            precioUnitario: importeTotal,
            porcentajeDescuento: 0,
            importeDescuento: 0,
            porcentajeDescuentoProveedor: 0,
            importeDescuentoProveedor: 0,
            importeDescuentoTotal: 0,
            importeFinal: importeTotal,
          },
        ];

    const noteReceipt: SalesReceipt = {
      idComprobante: `nota-${Date.now()}`,
      tipoDocumento: payload.tipoNota,
      tipoDocumentoDesc: isCreditNote ? 'Nota de Crédito Electrónica' : 'Nota de Débito Electrónica',
      numeroComprobante: numeroNota,
      idCliente: origin.idCliente,
      clienteNombre: origin.clienteNombre,
      clienteDocumento: origin.clienteDocumento,
      tipoPersona: origin.tipoPersona,
      fechaEmision,
      horaEmision,
      periodBucket: 'today',
      importeSubTotal,
      importeIgv,
      importeTotal,
      idMediPago: origin.idMediPago,
      medioPagoNombre: origin.medioPagoNombre,
      tipoPago: 'CON',
      montoInicial: importeTotal,
      importePendiente: 0,
      estado: 'PAG',
      idLocal: origin.idLocal,
      localNombre: origin.localNombre,
      vendedorCodigo: origin.vendedorCodigo,
      detalles: noteDetails,
      codigoTipoSunat: isCreditNote ? '07' : '08',
      estadoSunat: 'ACEPTADO',
      codigoRespuestaSunat: '0',
      mensajeSunat: `La ${isCreditNote ? 'Nota de Crédito' : 'Nota de Débito'} ${numeroNota} fue aceptada por SUNAT.`,
      hashCpe: buildMockSunatHash(numeroNota),
      comprobanteRefNumero: origin.numeroComprobante,
      motivoNotaCodigo: payload.codigoMotivo,
      motivoNotaDesc: `${payload.codigoMotivo} — ${payload.descripcionMotivo}${payload.sustento.trim() ? ` (${payload.sustento.trim()})` : ''}`,
    };

    // Si es Nota de Crédito por anulación o devolución total, devuelvo stock al almacén y marco el original como anulado
    if (isCreditNote && payload.anularTotal) {
      this.receipts.update((list) => [
        noteReceipt,
        ...list.map((r) =>
          r.idComprobante === origin.idComprobante
            ? {
                ...r,
                estado: 'ANU' as const,
                importePendiente: 0,
                estadoSunat: 'ANULADO' as const,
                mensajeSunat: `Anulado mediante Nota de Crédito ${numeroNota}.`,
              }
            : r,
        ),
      ]);

      const returnMap = new Map<string, number>();
      for (const d of origin.detalles) {
        returnMap.set(d.idProducto, (returnMap.get(d.idProducto) ?? 0) + d.cantidad);
      }
      const resultingStock = new Map<string, number>();
      this.products.update((items) =>
        items.map((p) => {
          const qty = returnMap.get(p.idProducto);
          if (!qty) return p;
          const nextStock = p.stockActual + qty;
          resultingStock.set(p.idProducto, nextStock);
          return { ...p, stockActual: nextStock };
        }),
      );

      let nextKardexId = (this.kardex()[0]?.idKardex ?? 512) + 1;
      const productMap = new Map(this.products().map((p) => [p.idProducto, p]));
      const returnKardex: KardexMovement[] = origin.detalles.map((d) => {
        const cost = productMap.get(d.idProducto)?.precioCosto ?? 0;
        return {
          idKardex: nextKardexId++,
          idLocal: origin.idLocal,
          localNombre: origin.localNombre,
          idProducto: d.idProducto,
          productoDesc: d.descProducto,
          tipoKardex: 'E',
          motivo: `Devolución por Nota de Crédito (${origin.numeroComprobante})`,
          tipoDocumento: 'NCR',
          numeroDocumento: numeroNota,
          fechaMovimiento: `${fechaEmision} ${horaEmision}`,
          cantidad: d.cantidad,
          precioCosto: cost,
          precioTotal: Number((cost * d.cantidad).toFixed(2)),
          existenciaResultante: resultingStock.get(d.idProducto) ?? 0,
        };
      });
      if (returnKardex.length > 0) {
        this.kardex.update((entries) => [...returnKardex.reverse(), ...entries]);
      }
    } else {
      this.receipts.update((list) => [noteReceipt, ...list]);
    }

    this.syncSeriesCorrelative(numeroNota);

    // Si la Web API .NET está conectada, envío la Nota de Crédito/Débito en vivo a SUNAT BETA
    if (this.sunatApi.apiOnline()) {
      void this.sunatApi.emitirNota(noteReceipt, origin, this.companyConfig()).then((resp) => {
        if (!resp) return;
        this.receipts.update((list) =>
          list.map((r) =>
            r.idComprobante === noteReceipt.idComprobante
              ? {
                  ...r,
                  estadoSunat: resp.exito ? 'ACEPTADO' : 'RECHAZADO',
                  codigoRespuestaSunat: resp.codigoRespuestaSunat,
                  mensajeSunat: resp.mensajeSunat,
                  hashCpe: resp.codigoHashSunat || r.hashCpe,
                  urlXmlReal: `${this.sunatApi.apiBaseUrl}${resp.urlDescargaXml}`,
                  urlCdrReal: resp.urlDescargaCdr ? `${this.sunatApi.apiBaseUrl}${resp.urlDescargaCdr}` : undefined,
                  enviadoPorApiReal: true,
                }
              : r,
          ),
        );
      });
    }

    return noteReceipt;
  }

  // Registro una Comunicación de Baja (RA para facturas) o Resumen Diario de anulación (RC para boletas)
  submitVoidCommunication(idComprobante: string, motivo: string): SunatVoidCommunication | null {
    const origin = this.receipts().find((r) => r.idComprobante === idComprobante);
    if (!origin) return null;

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const dateCompact = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
    const dateIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const tipo: 'RA' | 'RC' = origin.tipoDocumento === 'BOL' ? 'RC' : 'RA';
    const seq = String(this.sunatCommunications().length + 1).padStart(3, '0');
    const identificador = `${tipo}-${dateCompact}-${seq}`;
    const numeroTicket = `${Date.now()}`;

    const comm: SunatVoidCommunication = {
      idComunicacion: `com-${Date.now()}`,
      tipo,
      identificador,
      fechaComunicacion: dateIso,
      numeroComprobante: origin.numeroComprobante,
      motivo: motivo.trim() || 'Anulación solicitada por el emisor',
      numeroTicket,
      estado: 'ACEPTADO',
    };

    this.sunatCommunications.update((list) => [comm, ...list]);
    this.receipts.update((list) =>
      list.map((r) =>
        r.idComprobante === idComprobante
          ? {
              ...r,
              estado: 'ANU',
              importePendiente: 0,
              estadoSunat: 'ANULADO',
              ticketBaja: numeroTicket,
              mensajeSunat: `Dado de baja ante SUNAT con ${identificador} (Ticket ${numeroTicket}).`,
            }
          : r,
      ),
    );

    // Si la Web API .NET está conectada, envío la baja real (RA para Facturas, RC para Boletas)
    if (this.sunatApi.apiOnline()) {
      void this.sunatApi
        .enviarBaja(origin, motivo, this.sunatCommunications().length, this.companyConfig())
        .then((resp) => {
          if (!resp) return;
          this.sunatCommunications.update((list) =>
            list.map((c) =>
              c.idComunicacion === comm.idComunicacion
                ? {
                    ...c,
                    identificador: resp.identificadorBaja || c.identificador,
                    numeroTicket: resp.numeroTicketSunat || c.numeroTicket,
                    estado: resp.exito ? 'ACEPTADO' : 'PROCESANDO',
                  }
                : c,
            ),
          );
          this.receipts.update((list) =>
            list.map((r) =>
              r.idComprobante === idComprobante
                ? {
                    ...r,
                    ticketBaja: resp.numeroTicketSunat || r.ticketBaja,
                    mensajeSunat: `${resp.mensajeSunat} (Ticket SUNAT: ${resp.numeroTicketSunat})`,
                    urlXmlReal: `${this.sunatApi.apiBaseUrl}${resp.urlDescargaXml}`,
                    urlCdrReal: resp.urlDescargaCdr ? `${this.sunatApi.apiBaseUrl}${resp.urlDescargaCdr}` : undefined,
                    enviadoPorApiReal: true,
                  }
                : r,
            ),
          );
        });
    }

    return comm;
  }
}
