import { inject, Injectable } from '@angular/core';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ClientesService } from '../../clientes/services/clientes.service';
import { ConfiguracionService } from '../../configuracion/services/configuracion.service';
import {
  BajaApiDto,
  ComprobanteCompletoApiDto,
  ComprobanteResumenApiDto,
  CreditDebitNotePayload,
  PeriodFilter,
  RegisterSalePayload,
  SalesReceipt,
  SunatDocumentTypeCode,
  SunatStatusCode,
  SunatVoidCommunication,
} from '../models/venta.model';
import { SunatApiService } from './sunat-api.service';

// Servicio del módulo Ventas y Comprobantes conectado directamente a /api/comprobantes en el backend .NET
@Injectable({ providedIn: 'root' })
export class VentasService {
  private readonly api = inject(ApiClientService);
  private readonly auth = inject(AuthService);
  private readonly clientesService = inject(ClientesService);
  private readonly configuracionService = inject(ConfiguracionService);
  readonly sunatApi = inject(SunatApiService);

  // Listo todos los comprobantes electrónicos emitidos desde SQL Server
  async listar(): Promise<SalesReceipt[]> {
    const raw = await this.api.get<ComprobanteResumenApiDto[]>('/api/comprobantes');
    return raw.map((r) => this.mapearDesdeApi(r));
  }

  // Consulto el detalle completo de un comprobante por su ID
  async obtenerDetalle(idComprobante: string): Promise<SalesReceipt | null> {
    try {
      const dto = await this.api.get<ComprobanteCompletoApiDto>(
        `/api/comprobantes/${encodeURIComponent(idComprobante)}`,
      );
      return this.mapearDesdeApi(dto);
    } catch {
      return null;
    }
  }

  // Listo las Comunicaciones de Baja (RA) y Resúmenes Diarios (RC) enviados a SUNAT
  async listarBajas(): Promise<SunatVoidCommunication[]> {
    const raw = await this.api.get<BajaApiDto[]>('/api/comprobantes/bajas');
    return raw.map((b) => ({
      idComunicacion: b.idComunicacion,
      tipo: b.tipoEnvioBaja === 'RC' ? 'RC' : 'RA',
      identificador: b.codigoComunicacionSunat,
      fechaComunicacion: b.feComunicacion,
      numeroComprobante: b.numeroComprobante || '',
      motivo: b.descMotivoBaja,
      numeroTicket: b.numeroTicketSunat || '',
      estado: b.estadoEnvioSunat === 'ACEPTADO' ? 'ACEPTADO' : 'PROCESANDO',
    }));
  }

  // Calculo una vista previa del siguiente correlativo según las series y comprobantes de SQL Server
  async obtenerSiguienteNumero(tipoDocumento: 'BOL' | 'FAC', idLocal: number): Promise<string> {
    const [series, receipts] = await Promise.all([
      this.configuracionService.listarSeries(),
      this.listar(),
    ]);
    const prefix = tipoDocumento === 'FAC' ? `F00${idLocal}` : `B00${idLocal}`;
    const seriesRow = series.find((s) => s.serie === prefix);
    let maxCorr = seriesRow?.correlativoActual ?? 0;

    for (const r of receipts) {
      if (r.numeroComprobante.startsWith(`${prefix}-`)) {
        const n = Number(r.numeroComprobante.split('-')[1]);
        if (!Number.isNaN(n) && n > maxCorr) maxCorr = n;
      }
    }
    return `${prefix}-${String(maxCorr + 1).padStart(6, '0')}`;
  }

  // Registro la venta en SQL Server: correlativo atómico, descuento de stock, Kardex, cuotas y envío a SUNAT
  async registrarVenta(payload: RegisterSalePayload): Promise<SalesReceipt> {
    let idClienteReal = payload.idCliente;
    if (!this.esGuid(idClienteReal)) {
      const created = await this.clientesService.guardar({
        codigoCliente: '',
        tipoPersona: payload.tipoPersona,
        tipoDocumento: payload.tipoPersona === 'JUR' ? 'RUC' : 'DNI',
        numeroDocumento: payload.clienteDocumento.trim(),
        razonSocial: payload.clienteNombre.trim(),
        idDistrito: 1,
        distrito: 'Lima',
        direccion: 'Dirección registrada desde POS',
        correo: '',
        telefono: '',
      });
      idClienteReal = created.idCliente;
    }

    const { contadoId, creditoId } = await this.configuracionService.obtenerTiposPagoIds();
    const persisted = await this.api.post<ComprobanteCompletoApiDto>('/api/comprobantes/venta', {
      tipoDocumento: payload.tipoDocumento,
      idCliente: idClienteReal,
      idLocal: payload.idLocal,
      coMoneda: 'PEN',
      idTipoPago: payload.tipoPago === 'CRE' ? creditoId : contadoId,
      idMediPago: payload.idMediPago,
      montoInicial: payload.montoInicial,
      numeroCuotas: payload.tipoPago === 'CRE' ? payload.numeroCuotas : 0,
      nroOperacion: payload.nroOperacion.trim() || null,
      enviarSunatInmediato: true,
      items: payload.items.map((i) => ({
        idProducto: i.idProducto,
        cantidad: i.cantidad,
        porcentajeDescuento: i.porcentajeDescuento,
        porcentajeDescuentoProveedor: i.porcentajeDescuentoProveedor,
      })),
    });

    return this.mapearDesdeApi(persisted);
  }

  // Reenvío a SUNAT un comprobante que haya quedado pendiente u observado
  async reenviarSunat(idComprobante: string): Promise<SalesReceipt | null> {
    const dto = await this.api.post<ComprobanteCompletoApiDto>(
      `/api/comprobantes/${encodeURIComponent(idComprobante)}/enviar-sunat`,
      {},
    );
    return this.mapearDesdeApi(dto);
  }

  // Emito una Nota de Crédito (07) o Nota de Débito (08) electrónica contra el backend .NET
  async emitirNota(payload: CreditDebitNotePayload, origin: SalesReceipt): Promise<SalesReceipt> {
    const dto = await this.api.post<ComprobanteCompletoApiDto>('/api/comprobantes/nota', {
      idComprobanteOrigen: origin.idComprobante,
      tipoNota: payload.tipoNota,
      codigoMotivo: payload.codigoMotivo,
      descripcionMotivo: payload.descripcionMotivo,
      sustento: payload.sustento,
      montoAjuste: payload.montoAjuste,
      anularTotal: payload.anularTotal,
    });
    return this.mapearDesdeApi(dto);
  }

  // Envío una Comunicación de Baja (RA) o Resumen Diario (RC) al backend .NET
  async enviarBaja(origin: SalesReceipt, motivo: string): Promise<SunatVoidCommunication> {
    const res = await this.api.post<Partial<BajaApiDto>>(
      `/api/comprobantes/${encodeURIComponent(origin.idComprobante)}/baja`,
      {
        motivoBaja: motivo.trim() || 'Anulación solicitada por el emisor',
      },
    );

    const now = new Date();
    const pad2 = (n: number) => String(n).padStart(2, '0');
    const dateIso = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
    const tipo: 'RA' | 'RC' = origin.tipoDocumento === 'BOL' ? 'RC' : 'RA';

    return {
      idComunicacion: res?.idComunicacion || `com-${Date.now()}`,
      tipo,
      identificador: res?.codigoComunicacionSunat || `${tipo}-${dateIso.replaceAll('-', '')}-001`,
      fechaComunicacion: res?.feComunicacion || dateIso,
      numeroComprobante: origin.numeroComprobante,
      motivo: motivo.trim() || 'Anulación solicitada por el emisor',
      numeroTicket: res?.numeroTicketSunat || '',
      estado: res?.estadoEnvioSunat === 'ACEPTADO' ? 'ACEPTADO' : 'PROCESANDO',
    };
  }

  private mapearDesdeApi(r: ComprobanteResumenApiDto | ComprobanteCompletoApiDto): SalesReceipt {
    const upper = (r.tipoDocumento || '').toUpperCase();
    const tipo =
      upper === 'BOL' || upper === '03'
        ? 'BOL'
        : upper === 'NCR' || upper === '07'
          ? 'NCR'
          : upper === 'NDB' || upper === '08'
            ? 'NDB'
            : 'FAC';
    const fechaRaw = r.fechaEmision || new Date().toISOString();
    const fechaEmision = fechaRaw.slice(0, 10);
    const horaEmision = fechaRaw.length >= 16 ? fechaRaw.slice(11, 16) : '00:00';
    const baseApi = this.sunatApi.apiBaseUrl;
    const detallesRaw = 'detalles' in r && Array.isArray(r.detalles) ? r.detalles : [];
    const diffDays = Math.floor((Date.now() - Date.parse(`${fechaEmision}T00:00:00`)) / 86_400_000);
    const periodBucket: PeriodFilter = Number.isNaN(diffDays)
      ? 'month'
      : diffDays <= 1
        ? 'today'
        : diffDays <= 7
          ? 'week'
          : 'month';
    const stUpper = (r.estadoEnvioSunat || '').toUpperCase();
    const estadoSunat: SunatStatusCode =
      stUpper === 'ACEPTADO' || stUpper === 'OBSERVADO' || stUpper === 'RECHAZADO' || stUpper === 'ANULADO'
        ? stUpper
        : 'PENDIENTE';

    return {
      idComprobante: r.idComprobante,
      tipoDocumento: tipo,
      tipoDocumentoDesc:
        tipo === 'FAC'
          ? 'Factura Electrónica'
          : tipo === 'BOL'
            ? 'Boleta de Venta'
            : tipo === 'NCR'
              ? 'Nota de Crédito Electrónica'
              : 'Nota de Débito Electrónica',
      numeroComprobante: r.numeroComprobante || '',
      idCliente: r.idCliente,
      clienteNombre: r.clienteNombre || 'Cliente',
      clienteDocumento: r.clienteNumeroDoc || '',
      tipoPersona: r.clienteTipoDoc === 'RUC' ? 'JUR' : 'NAT',
      fechaEmision,
      horaEmision,
      periodBucket,
      importeSubTotal: Number(r.importeSubxTotal ?? 0),
      importeIgv: Number(r.importeIgvx ?? 0),
      importeTotal: Number(r.importeTotal ?? 0),
      idMediPago: r.idMediPago ?? 1,
      medioPagoNombre: r.descMedioPago || 'Efectivo / QR',
      tipoPago: r.codigoTipoPago === 'CRE' || Number(r.importePendiente) > 0 ? 'CRE' : 'CON',
      montoInicial: Number(r.montoInicial ?? 0),
      importePendiente: Number(r.importePendiente ?? 0),
      estado: r.tiEstado === 'ANU' ? 'ANU' : Number(r.importePendiente) === 0 ? 'PAG' : 'ACT',
      idLocal: r.idLocal ?? 1,
      localNombre: r.descLocal || 'Sede Central',
      vendedorCodigo: this.auth.currentUserCode() || 'ADMIN01',
      detalles: detallesRaw.map((d) => ({
        idProducto: d.idProducto,
        codigoProducto: d.codigoProducto || 'SKU',
        descProducto: d.descProducto || 'Producto',
        cantidad: d.numeroCantidad,
        precioUnitario: Number(d.importePrecio),
        porcentajeDescuento: 0,
        importeDescuento: Number(d.importeDescuentoTotal),
        porcentajeDescuentoProveedor: 0,
        importeDescuentoProveedor: 0,
        importeDescuentoTotal: Number(d.importeDescuentoTotal),
        importeFinal: Number(d.importeFinal),
      })),
      codigoTipoSunat:
        (r.codigoSunatDoc as SunatDocumentTypeCode) ||
        (tipo === 'FAC' ? '01' : tipo === 'BOL' ? '03' : tipo === 'NCR' ? '07' : '08'),
      estadoSunat,
      codigoRespuestaSunat: r.codigoRespuestaSunat || '',
      mensajeSunat: r.mensajeRespuestaSunat || '',
      hashCpe: r.codigoHashSunat || '',
      comprobanteRefNumero: r.numeroComprobanteModificado || undefined,
      motivoNotaCodigo: r.codigoMotivoNota || undefined,
      motivoNotaDesc: r.descMotivoNota || undefined,
      urlXmlReal: r.rutaArchivoXml && baseApi ? `${baseApi}${r.rutaArchivoXml}` : undefined,
      urlCdrReal: r.rutaArchivoCdr && baseApi ? `${baseApi}${r.rutaArchivoCdr}` : undefined,
      enviadoPorApiReal: Boolean(r.rutaArchivoXml || r.codigoHashSunat),
    };
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
