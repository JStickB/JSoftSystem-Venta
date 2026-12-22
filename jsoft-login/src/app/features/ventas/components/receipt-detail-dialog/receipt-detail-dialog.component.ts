import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { CompanyFiscalConfig } from '../../../configuracion/models/configuracion.model';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { SalesReceipt } from '../../models/venta.model';
import { SunatApiService } from '../../services/sunat-api.service';

@Component({
  selector: 'app-receipt-detail-dialog',
  imports: [CurrencyPipe],
  templateUrl: './receipt-detail-dialog.component.html',
})
export class ReceiptDetailDialogComponent {
  private readonly configService = inject(ConfiguracionService);
  private readonly sunatApi = inject(SunatApiService);

  readonly receipt = input<SalesReceipt | null>(null);
  readonly closed = output<void>();

  private readonly dialogEl = viewChild<ElementRef<HTMLDialogElement>>('dialogEl');
  protected readonly companyConfig = signal<CompanyFiscalConfig>(this.configService.obtenerEmpresaSincrono());

  constructor() {
    void this.configService.obtenerEmpresa().then((cfg) => this.companyConfig.set(cfg));
  }

  // Armo la cadena oficial que SUNAT exige incrustar en el código QR del comprobante
  protected readonly qrPayload = computed(() => {
    const rec = this.receipt();
    if (!rec) return '';
    const cfg = this.companyConfig();
    const [serie = '', corr = ''] = rec.numeroComprobante.split('-');
    const docClientCode = rec.tipoPersona === 'JUR' ? '6' : '1';
    return `${cfg.ruc}|${rec.codigoTipoSunat ?? '01'}|${serie}|${corr}|${rec.importeIgv.toFixed(2)}|${rec.importeTotal.toFixed(2)}|${rec.fechaEmision}|${docClientCode}|${rec.clienteDocumento}|${rec.hashCpe ?? ''}|`;
  });

  // Dibujo una matriz QR determinística (21x21 con 3 esquinas de posición) basada en el texto del comprobante
  protected readonly qrCells = computed(() => {
    const text = this.qrPayload();
    const cells: { key: string; x: number; y: number }[] = [];
    const isFinder = (x: number, y: number) =>
      (x < 7 && y < 7) || (x >= 14 && y < 7) || (x < 7 && y >= 14);
    const finderOn = (lx: number, ly: number) =>
      lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);

    let seed = 2166136261;
    for (let i = 0; i < text.length; i++) {
      seed = Math.imul(seed ^ text.charCodeAt(i), 16777619);
    }

    for (let y = 0; y < 21; y++) {
      for (let x = 0; x < 21; x++) {
        let on = false;
        if (isFinder(x, y)) {
          const lx = x >= 14 ? x - 14 : x;
          const ly = y >= 14 ? y - 14 : y;
          on = finderOn(lx, ly);
        } else {
          const bit = Math.abs(Math.imul(seed ^ (x * 37 + y * 97), 2654435761)) % 3;
          on = bit === 0;
        }
        if (on) cells.push({ key: `${x}-${y}`, x, y });
      }
    }
    return cells;
  });

  open(): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }

  close(): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog?.open) {
      dialog.close();
    }
  }

  protected sunatStatusLabel(status?: string): string {
    switch (status) {
      case 'ACEPTADO':
        return 'SUNAT: Aceptado';
      case 'PENDIENTE':
        return 'SUNAT: Pendiente';
      case 'OBSERVADO':
        return 'SUNAT: Observado';
      case 'RECHAZADO':
        return 'SUNAT: Rechazado';
      case 'ANULADO':
        return 'SUNAT: Anulado';
      default:
        return 'SUNAT: Aceptado';
    }
  }

  protected sunatBadgeClass(status?: string): string {
    switch (status) {
      case 'PENDIENTE':
      case 'OBSERVADO':
        return 'bg-amber-400/25 text-amber-100 border border-amber-300/40';
      case 'RECHAZADO':
      case 'ANULADO':
        return 'bg-rose-500/30 text-rose-100 border border-rose-300/40';
      default:
        return 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40';
    }
  }

  // Si vino de nuestra API .NET descargo el XML firmado real con Cookie HttpOnly vía Blob; si no, genero uno local escapado
  protected async downloadXml(rec: SalesReceipt): Promise<void> {
    const cfg = this.companyConfig();
    const filename = `${cfg.ruc}-${rec.codigoTipoSunat ?? '01'}-${rec.numeroComprobante}.xml`;
    if (rec.urlXmlReal) {
      const ok = await this.sunatApi.descargarArchivoProtegido(rec.urlXmlReal, filename);
      if (ok) return;
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.1</cbc:UBLVersionID>
  <cbc:CustomizationID>2.0</cbc:CustomizationID>
  <cbc:ID>${this.escapeXml(rec.numeroComprobante)}</cbc:ID>
  <cbc:IssueDate>${this.escapeXml(rec.fechaEmision)}</cbc:IssueDate>
  <cbc:InvoiceTypeCode>${this.escapeXml(rec.codigoTipoSunat ?? '01')}</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>PEN</cbc:DocumentCurrencyCode>
  <!-- Emisor: ${this.escapeXml(cfg.ruc)} - ${this.escapeXml(cfg.razonSocial)} (Ubigeo ${this.escapeXml(cfg.ubigeo)}) -->
  <!-- Cliente: ${this.escapeXml(rec.clienteDocumento)} - ${this.escapeXml(rec.clienteNombre)} -->
  <!-- Subtotal: ${rec.importeSubTotal.toFixed(2)} | IGV: ${rec.importeIgv.toFixed(2)} | Total: ${rec.importeTotal.toFixed(2)} -->
  <!-- DigestValue: ${this.escapeXml(rec.hashCpe ?? '')} -->
</Invoice>`;
    this.triggerDownload(filename, xml, 'application/xml');
  }

  // Si vino de nuestra API .NET descargo el CDR oficial con Cookie HttpOnly vía Blob; si no, uno simulado
  protected async downloadCdr(rec: SalesReceipt): Promise<void> {
    const cfg = this.companyConfig();
    const filename = `R-${cfg.ruc}-${rec.codigoTipoSunat ?? '01'}-${rec.numeroComprobante}.xml`;
    if (rec.urlCdrReal) {
      const ok = await this.sunatApi.descargarArchivoProtegido(rec.urlCdrReal, filename);
      if (ok) return;
    }
    const cdr = `<?xml version="1.0" encoding="UTF-8"?>
<ApplicationResponse>
  <ResponseCode>${this.escapeXml(rec.codigoRespuestaSunat || '0')}</ResponseCode>
  <DocumentID>${this.escapeXml(rec.numeroComprobante)}</DocumentID>
  <Description>${this.escapeXml(rec.mensajeSunat ?? 'Aceptado por SUNAT')}</Description>
  <Environment>${this.escapeXml(cfg.entornoSunat)}</Environment>
</ApplicationResponse>`;
    this.triggerDownload(filename, cdr, 'application/xml');
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
      .replace(/--/g, '- -');
  }

  protected printReceipt(): void {
    window.print();
  }

  private triggerDownload(filename: string, content: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  protected onBackdropClick(event: MouseEvent): void {
    const dialog = this.dialogEl()?.nativeElement;
    if (dialog && event.target === dialog) {
      dialog.close();
    }
  }
}
