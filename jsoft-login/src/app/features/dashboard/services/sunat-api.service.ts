import { Injectable, signal } from '@angular/core';
import { CompanyFiscalConfig, SalesReceipt } from '../models/sales-schema.model';

export interface SunatApiEmitResponse {
  exito: boolean;
  entorno: string;
  numeroComprobante: string;
  estadoSunat: 'ACEPTADO' | 'RECHAZADO';
  codigoRespuestaSunat: string;
  mensajeSunat: string;
  codigoHashSunat: string;
  importeGravado: number;
  importeExonerado?: number;
  importeInafecto?: number;
  importeIgv: number;
  importeTotal: number;
  nombreArchivoXml: string;
  nombreArchivoCdr: string | null;
  urlDescargaXml: string;
  urlDescargaCdr: string | null;
}

export interface SunatApiBajaResponse {
  exito: boolean;
  entorno: string;
  identificadorBaja: string;
  numeroTicketSunat: string;
  estadoSunat: 'ACEPTADO' | 'RECHAZADO';
  codigoRespuestaSunat: string;
  mensajeSunat: string;
  nombreArchivoXml: string;
  nombreArchivoCdr: string | null;
  urlDescargaXml: string;
  urlDescargaCdr: string | null;
}

// Con este servicio conecto Angular con nuestra Web API en .NET (localhost:5080) para enviar a SUNAT BETA
@Injectable({ providedIn: 'root' })
export class SunatApiService {
  readonly apiBaseUrl = 'http://localhost:5080';
  readonly apiOnline = signal(false);

  constructor() {
    // Solo verifico la API local cuando corro en localhost (en GitHub Pages o tests no hace falta)
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      void this.checkHealth();
    }
  }

  // Consulto el endpoint /api/sunat/health para saber si la Web API .NET está levantada
  async checkHealth(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${this.apiBaseUrl}/api/sunat/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const ok = res.ok;
      this.apiOnline.set(ok);
      return ok;
    } catch {
      this.apiOnline.set(false);
      return false;
    }
  }

  // Envío un comprobante de Angular a la Web API .NET para firmarlo y transmitirlo a SUNAT BETA
  async emitirComprobante(
    receipt: SalesReceipt,
    company: CompanyFiscalConfig,
  ): Promise<SunatApiEmitResponse | null> {
    const [serie = 'F001', corrRaw = '1'] = receipt.numeroComprobante.split('-');
    const correlativo = Math.max(1, Number.parseInt(corrRaw, 10) || 1);
    const tipoDocumento = receipt.tipoDocumento === 'BOL' ? '03' : '01';

    const payload = {
      tipoDocumento,
      serie,
      correlativo,
      moneda: 'PEN',
      formaPago: receipt.tipoPago === 'CRE' ? 'Credito' : 'Contado',
      emisor: {
        ruc: company.ruc,
        razonSocial: company.razonSocial,
        nombreComercial: company.nombreComercial,
        ubigeo: company.ubigeo,
        direccion: company.direccionFiscal,
        codigoLocal: '0000',
      },
      cliente: {
        tipoDocumento: receipt.tipoPersona === 'JUR' ? '6' : '1',
        numeroDocumento: receipt.clienteDocumento,
        razonSocial: receipt.clienteNombre,
      },
      items: receipt.detalles.map((d) => ({
        codigo: d.codigoProducto,
        descripcion: d.descProducto,
        unidadSunat: 'NIU',
        afectacionIgv: '10',
        cantidad: d.cantidad,
        precioUnitarioConIgv: Number((d.importeFinal / Math.max(1, d.cantidad)).toFixed(2)),
      })),
    };

    try {
      const res = await fetch(`${this.apiBaseUrl}/api/sunat/emitir`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      this.apiOnline.set(true);
      return (await res.json()) as SunatApiEmitResponse;
    } catch {
      this.apiOnline.set(false);
      return null;
    }
  }

  // Envío Nota de Crédito (07) o Nota de Débito (08) a nuestra Web API .NET -> SUNAT BETA
  async emitirNota(
    note: SalesReceipt,
    origin: SalesReceipt,
    company: CompanyFiscalConfig,
  ): Promise<SunatApiEmitResponse | null> {
    const [serie = 'FC01', corrRaw = '1'] = note.numeroComprobante.split('-');
    const correlativo = Math.max(1, Number.parseInt(corrRaw, 10) || 1);
    const endpoint = note.tipoDocumento === 'NCR' ? '/api/sunat/nota-credito' : '/api/sunat/nota-debito';

    const payload = {
      serie,
      correlativo,
      moneda: 'PEN',
      tipoDocModificado: origin.tipoDocumento === 'BOL' ? '03' : '01',
      numeroDocModificado: origin.numeroComprobante,
      codigoMotivo: note.motivoNotaCodigo || '01',
      descripcionMotivo: note.motivoNotaDesc || 'Ajuste de comprobante',
      emisor: {
        ruc: company.ruc,
        razonSocial: company.razonSocial,
        nombreComercial: company.nombreComercial,
        ubigeo: company.ubigeo,
        direccion: company.direccionFiscal,
        codigoLocal: '0000',
      },
      cliente: {
        tipoDocumento: origin.tipoPersona === 'JUR' ? '6' : '1',
        numeroDocumento: origin.clienteDocumento,
        razonSocial: origin.clienteNombre,
      },
      items: note.detalles.map((d) => ({
        codigo: d.codigoProducto,
        descripcion: d.descProducto,
        unidadSunat: 'NIU',
        afectacionIgv: '10',
        cantidad: d.cantidad,
        precioUnitarioConIgv: Number((d.importeFinal / Math.max(1, d.cantidad)).toFixed(2)),
      })),
    };

    try {
      const res = await fetch(`${this.apiBaseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      this.apiOnline.set(true);
      return (await res.json()) as SunatApiEmitResponse;
    } catch {
      this.apiOnline.set(false);
      return null;
    }
  }

  // Envío Comunicación de Baja (RA para Facturas) o Resumen Diario (RC para Boletas) a nuestra Web API .NET
  async enviarBaja(
    origin: SalesReceipt,
    motivo: string,
    correlativoBaja: number,
    company: CompanyFiscalConfig,
  ): Promise<SunatApiBajaResponse | null> {
    const [serie = 'F001', corrRaw = '1'] = origin.numeroComprobante.split('-');
    const correlativoAfectado = Math.max(1, Number.parseInt(corrRaw, 10) || 1);
    const isBoleta = origin.tipoDocumento === 'BOL';

    const endpoint = isBoleta ? '/api/sunat/resumen-diario' : '/api/sunat/baja';
    const payload = isBoleta
      ? {
          correlativoResumen: correlativoBaja,
          serieBoleta: serie,
          correlativoBoleta: correlativoAfectado,
          estadoItem: '3',
          moneda: 'PEN',
          importeTotal: origin.importeTotal,
          afectacionIgv: '10',
          cliente: {
            tipoDocumento: origin.tipoPersona === 'JUR' ? '6' : '1',
            numeroDocumento: origin.clienteDocumento,
            razonSocial: origin.clienteNombre,
          },
          emisor: {
            ruc: company.ruc,
            razonSocial: company.razonSocial,
            nombreComercial: company.nombreComercial,
            ubigeo: company.ubigeo,
            direccion: company.direccionFiscal,
            codigoLocal: '0000',
          },
        }
      : {
          correlativoBaja,
          tipoDocAfectado: '01',
          serieAfectada: serie,
          correlativoAfectado,
          motivoBaja: motivo.trim() || 'Anulación solicitada por el emisor',
          emisor: {
            ruc: company.ruc,
            razonSocial: company.razonSocial,
            nombreComercial: company.nombreComercial,
            ubigeo: company.ubigeo,
            direccion: company.direccionFiscal,
            codigoLocal: '0000',
          },
        };

    try {
      const res = await fetch(`${this.apiBaseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) return null;
      this.apiOnline.set(true);
      return (await res.json()) as SunatApiBajaResponse;
    } catch {
      this.apiOnline.set(false);
      return null;
    }
  }
}
