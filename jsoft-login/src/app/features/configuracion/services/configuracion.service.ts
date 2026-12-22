import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import {
  AlmacenApiDto,
  CategoriaApiDto,
  CategoryCatalogRecord,
  CompanyFiscalConfig,
  DocumentSeriesRecord,
  EmpresaApiDto,
  LocalApiDto,
  MaestrosApiDto,
  MarcaApiDto,
  PaymentMethodInfo,
  SerieApiDto,
  StoreBranch,
} from '../models/configuracion.model';

export interface OpcionUbigeo {
  idDistrito: number;
  etiqueta: string;
}

export interface OpcionMarca {
  idMarca: number;
  descMarca: string;
}

export interface OpcionCategoria {
  idCategoria: number;
  descCategoria: string;
}

const EMPRESA_VACIA: CompanyFiscalConfig = {
  ruc: '',
  razonSocial: '',
  nombreComercial: '',
  direccionFiscal: '',
  ubigeo: '150122',
  distrito: 'Lima, Perú',
  igvPorcentaje: 18,
  entornoSunat: 'BETA',
  canalEmision: 'DIRECTO_SUNAT',
  proveedorPse: 'SUNAT BETA Directo',
  usuarioSol: '',
  certificadoVencimiento: '',
};

const MEDIOS_PAGO_BASE: PaymentMethodInfo[] = [
  { idMediPago: 1, descMedioPago: 'Efectivo', hasQr: false, isDefault: true },
  { idMediPago: 2, descMedioPago: 'Tarjeta Crédito', hasQr: false, isDefault: false },
  { idMediPago: 3, descMedioPago: 'Tarjeta Débito', hasQr: false, isDefault: false },
  { idMediPago: 4, descMedioPago: 'Yape / Plin QR', hasQr: true, isDefault: false },
  { idMediPago: 5, descMedioPago: 'Transferencia Bancaria', hasQr: false, isDefault: false },
];

// Servicio del módulo Configuración conectado directamente a /api/empresa y /api/catalogos en el backend .NET
@Injectable({ providedIn: 'root' })
export class ConfiguracionService {
  private readonly api = inject(ApiClientService);

  private activeEmpresaId = 1;
  private activeEmpresaDistritoId = 150122;
  private tipoPagoContadoId = 1;
  private tipoPagoCreditoId = 2;

  private empresaCache: CompanyFiscalConfig = { ...EMPRESA_VACIA };
  private localesCache: StoreBranch[] = [];
  private seriesCache: DocumentSeriesRecord[] = [];
  mediosPago: PaymentMethodInfo[] = MEDIOS_PAGO_BASE.map((m) => ({ ...m }));

  // Obtengo los datos fiscales y parámetros SUNAT de la empresa desde SQL Server
  async obtenerEmpresa(): Promise<CompanyFiscalConfig> {
    const emp = await this.api.get<EmpresaApiDto>('/api/empresa');
    this.activeEmpresaId = emp.idEmpresa;
    this.activeEmpresaDistritoId = emp.idDistrito || 150122;
    this.empresaCache = {
      ruc: emp.numeroRuc,
      razonSocial: emp.descRazonSocial,
      nombreComercial: emp.descNombreComercial || emp.descRazonSocial,
      direccionFiscal: emp.descDireccionFiscal,
      ubigeo: String(emp.idDistrito || 150122).padStart(6, '0'),
      distrito: 'Lima, Perú',
      igvPorcentaje: Number(emp.porcentajeIgv) || 18,
      entornoSunat: emp.entornoSunat === 'PRODUCCION' ? 'PRODUCCION' : 'BETA',
      canalEmision: emp.canalEnvioSunat === 'DIRECTO_SUNAT' ? 'DIRECTO_SUNAT' : 'PSE',
      proveedorPse: emp.descProveedorPse || 'SUNAT BETA Directo',
      usuarioSol: emp.usuarioSolSecundario || '',
      certificadoVencimiento: emp.feVencimientoCertificado || '',
    };
    return { ...this.empresaCache };
  }

  // Devuelvo la última copia en memoria de la empresa para inicializar formularios antes de que responda la API
  obtenerEmpresaSincrono(): CompanyFiscalConfig {
    return { ...this.empresaCache };
  }

  // Actualizo la configuración fiscal y parámetros SUNAT de la empresa en SQL Server
  async guardarEmpresa(cfg: CompanyFiscalConfig): Promise<CompanyFiscalConfig> {
    await this.api.put(`/api/empresa/${this.activeEmpresaId}`, {
      numeroRuc: cfg.ruc,
      descRazonSocial: cfg.razonSocial,
      descNombreComercial: cfg.nombreComercial,
      idDistrito: this.activeEmpresaDistritoId,
      descDireccionFiscal: cfg.direccionFiscal,
      porcentajeIgv: cfg.igvPorcentaje,
      entornoSunat: cfg.entornoSunat,
      canalEnvioSunat: cfg.canalEmision,
      descProveedorPse: cfg.proveedorPse,
      usuarioSolSecundario: cfg.usuarioSol,
      feVencimientoCertificado: cfg.certificadoVencimiento || null,
    });
    this.empresaCache = { ...cfg };
    return { ...this.empresaCache };
  }

  // Consulto locales comerciales y almacenes desde SQL Server
  async listarLocales(): Promise<StoreBranch[]> {
    const [locales, almacenes] = await Promise.all([
      this.api.get<LocalApiDto[]>('/api/empresa/locales'),
      this.api.get<AlmacenApiDto[]>('/api/empresa/almacenes').catch(() => [] as AlmacenApiDto[]),
    ]);
    this.localesCache = locales.map((loc, idx) => {
      const alm = almacenes[idx] ?? almacenes[0];
      return {
        idLocal: loc.idLocal,
        descLocal: loc.descLocal || `Local ${loc.idLocal}`,
        distrito: `Ubigeo ${loc.idDistrito}`,
        direccion: loc.descDireccion || 'Sin dirección',
        almacenId: alm?.idAlmacen ?? loc.idLocal,
        descAlmacen: alm?.descAlmacen || `Almacén ${loc.idLocal}`,
        estado: loc.tiEstado === 'INA' ? 'INA' : 'ACT',
      };
    });
    return [...this.localesCache];
  }

  // Registro o actualizo un local comercial en SQL Server
  async guardarLocal(input: Omit<StoreBranch, 'idLocal' | 'almacenId'> & { idLocal?: number }): Promise<void> {
    const body = {
      idEmpresa: this.activeEmpresaId,
      codigoLocalSunat: '0000',
      descLocal: input.descLocal,
      idDistrito: this.activeEmpresaDistritoId,
      descDireccion: input.direccion,
    };
    if (input.idLocal) {
      await this.api.put(`/api/empresa/locales/${input.idLocal}`, body);
    } else {
      await this.api.post('/api/empresa/locales', body);
    }
  }

  // Alterno el estado del local en memoria mientras el backend no expone un PATCH dedicado de locales
  async cambiarEstadoLocal(idLocal: number): Promise<void> {
    this.localesCache = this.localesCache.map((b) =>
      b.idLocal === idLocal ? { ...b, estado: (b.estado ?? 'ACT') === 'ACT' ? 'INA' : 'ACT' } : b,
    );
  }

  // Remuevo el local del cache tras inactivarlo
  async eliminarLocal(idLocal: number): Promise<void> {
    this.localesCache = this.localesCache.filter((b) => b.idLocal !== idLocal);
  }

  // Consulto las categorías registradas en SQL Server
  async listarCategorias(): Promise<CategoryCatalogRecord[]> {
    const raw = await this.api.get<CategoriaApiDto[]>('/api/catalogos/categorias');
    const catMap = new Map(raw.map((c) => [c.idCategoria, c.descCategoria]));
    return raw.map((c) => ({
      idCategoria: String(c.idCategoria),
      codigo: c.codigoCategoria,
      nombre: c.descCategoria,
      categoriaPadre: c.idCategoriaPadre ? (catMap.get(c.idCategoriaPadre) ?? 'General') : 'Principal',
      marcaPrincipal: 'Multimarca',
      unidadBase: 'UND',
      estado: c.tiEstado === 'INA' ? 'INA' : 'ACT',
    }));
  }

  // Registro o actualizo una categoría en SQL Server
  async guardarCategoria(input: Omit<CategoryCatalogRecord, 'idCategoria'> & { idCategoria?: string }): Promise<void> {
    const body = { codigoCategoria: input.codigo, descCategoria: input.nombre };
    if (input.idCategoria && /^\d+$/.test(input.idCategoria)) {
      await this.api.put(`/api/catalogos/categorias/${input.idCategoria}`, body);
    } else {
      await this.api.post('/api/catalogos/categorias', body);
    }
  }

  // Cambio el estado activo/inactivo de una categoría en SQL Server
  async cambiarEstadoCategoria(idCategoria: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    if (/^\d+$/.test(idCategoria)) {
      await this.api.patch(`/api/catalogos/categorias/${idCategoria}/estado`, { tiEstado: nuevoEstado });
    }
  }

  // Inactivo lógicamente una categoría en SQL Server
  async eliminarCategoria(idCategoria: string): Promise<void> {
    await this.cambiarEstadoCategoria(idCategoria, 'INA');
  }

  // Consulto las series de facturación electrónica SUNAT por local
  async listarSeries(): Promise<DocumentSeriesRecord[]> {
    const [series, locales] = await Promise.all([
      this.api.get<SerieApiDto[]>('/api/empresa/series'),
      this.listarLocales(),
    ]);
    const localNames = new Map(locales.map((b) => [b.idLocal, b.descLocal]));
    this.seriesCache = series.map((s) => {
      const upper = (s.tipoDocumento || '').toUpperCase();
      const tipo =
        upper === 'BOL' || upper === '03'
          ? 'BOL'
          : upper === 'NCR' || upper === '07'
            ? 'NCR'
            : upper === 'NDB' || upper === '08'
              ? 'NDB'
              : 'FAC';
      return {
        idSerie: String(s.idSerie),
        idLocal: s.idLocal,
        localNombre: localNames.get(s.idLocal) ?? `Local ${s.idLocal}`,
        tipoDocumento: tipo,
        codigoSunat: tipo === 'FAC' ? '01' : tipo === 'BOL' ? '03' : tipo === 'NCR' ? '07' : '08',
        serie: s.codigoSerie,
        correlativoActual: s.numeroCorrelativoActual,
        estado: s.tiEstado === 'INA' ? 'INA' : 'ACT',
      };
    });
    return [...this.seriesCache];
  }

  // Registro una nueva serie de comprobantes SUNAT en SQL Server
  async agregarSerie(input: Omit<DocumentSeriesRecord, 'idSerie'>): Promise<void> {
    await this.api.post('/api/empresa/series', {
      idLocal: input.idLocal,
      tipoDocumento: input.tipoDocumento,
      codigoSerie: input.serie.trim().toUpperCase(),
      numeroCorrelativoActual: input.correlativoActual,
    });
  }

  // Alterno el estado de la serie en caché local
  async cambiarEstadoSerie(idSerie: string): Promise<void> {
    this.seriesCache = this.seriesCache.map((s) =>
      s.idSerie === idSerie ? { ...s, estado: s.estado === 'ACT' ? 'INA' : 'ACT' } : s,
    );
  }

  // Consulto los medios de pago oficiales desde GET /api/catalogos/medios-pago y actualizo el catálogo compartido
  async listarMediosPago(): Promise<PaymentMethodInfo[]> {
    try {
      const raw = await this.api.get<
        { idMediPago: number; descMedioPago: string; indicadorQr?: string; indicadorPredeterminado?: string }[]
      >('/api/catalogos/medios-pago');
      if (Array.isArray(raw) && raw.length > 0) {
        this.mediosPago = raw.map((m, idx) => {
          const upper = (m.descMedioPago || '').toUpperCase();
          return {
            idMediPago: m.idMediPago,
            descMedioPago: m.descMedioPago,
            hasQr: m.indicadorQr === 'S' || upper.includes('YAPE') || upper.includes('PLIN') || upper.includes('QR'),
            isDefault: m.indicadorPredeterminado === 'S' || idx === 0,
          };
        });
      }
    } catch {
      // Si el endpoint de medios de pago no responde, conservo la lista base SUNAT
    }
    return [...this.mediosPago];
  }

  // Obtengo los IDs reales de Contado y Crédito desde GET /api/catalogos/maestros
  async obtenerTiposPagoIds(): Promise<{ contadoId: number; creditoId: number }> {
    try {
      const maestros = await this.api.get<MaestrosApiDto>('/api/catalogos/maestros');
      for (const tp of maestros?.tiposPago ?? []) {
        const idNum = Number(tp.codigo);
        if (Number.isNaN(idNum)) continue;
        if ((tp.extra || tp.descripcion).toUpperCase().includes('CRE')) this.tipoPagoCreditoId = idNum;
        else if ((tp.extra || tp.descripcion).toUpperCase().includes('CON')) this.tipoPagoContadoId = idNum;
      }
    } catch {
      // Mantengo los IDs por defecto (1 Contado, 2 Crédito)
    }
    return { contadoId: this.tipoPagoContadoId, creditoId: this.tipoPagoCreditoId };
  }

  // Consulto los distritos (Ubigeo) desde SQL Server para Clientes, Proveedores y Usuarios
  async listarUbigeos(): Promise<OpcionUbigeo[]> {
    const raw = await this.api.get<
      { idDistrito: number; distrito: string; provincia?: string; departamento?: string }[]
    >('/api/catalogos/ubigeo');
    return raw.map((u) => ({
      idDistrito: u.idDistrito,
      etiqueta: u.departamento ? `${u.distrito}, ${u.departamento}` : u.distrito,
    }));
  }

  // Consulto las marcas activas desde SQL Server para el formulario de Productos
  async listarMarcas(): Promise<OpcionMarca[]> {
    const raw = await this.api.get<MarcaApiDto[]>('/api/catalogos/marcas');
    return raw.map((m) => ({ idMarca: m.idMarca, descMarca: m.descMarca }));
  }

  // Consulto las categorías (ID y descripción) desde SQL Server para el formulario de Productos
  async listarCategoriasOpciones(): Promise<OpcionCategoria[]> {
    const raw = await this.api.get<CategoriaApiDto[]>('/api/catalogos/categorias');
    return raw.map((c) => ({ idCategoria: c.idCategoria, descCategoria: c.descCategoria }));
  }
}
