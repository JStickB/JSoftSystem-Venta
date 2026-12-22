import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { DocumentTypeCode, SunatDocumentTypeCode } from '../../../ventas/models/venta.model';
import { CompanyFiscalConfig, DocumentSeriesRecord, StoreBranch } from '../../models/configuracion.model';
import { ConfiguracionService } from '../../services/configuracion.service';

// Subcomponente de la pestaña Facturación SUNAT (emisor y series electrónicas por sucursal)
@Component({
  selector: 'app-tab-facturacion-sunat',
  imports: [FormsModule],
  templateUrl: './tab-facturacion-sunat.component.html',
})
export class TabFacturacionSunatComponent {
  private readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly locales = signal<StoreBranch[]>([]);
  protected readonly series = signal<DocumentSeriesRecord[]>([]);
  protected readonly fiscalDraft = signal<CompanyFiscalConfig>(this.configService.obtenerEmpresaSincrono());
  protected readonly avisoGuardado = signal('');

  protected readonly nuevaSerieLocalId = signal<number>(1);
  protected readonly nuevaSerieTipo = signal<DocumentTypeCode>('FAC');
  protected readonly nuevaSerieCodigo = signal('');

  constructor() {
    void this.cargarConfiguracionFiscal();
  }

  // Cargo los datos fiscales de la empresa, sus locales y sus series de comprobantes
  private async cargarConfiguracionFiscal(): Promise<void> {
    try {
      const [empresa, locales, series] = await Promise.all([
        this.configService.obtenerEmpresa(),
        this.configService.listarLocales(),
        this.configService.listarSeries(),
      ]);
      this.fiscalDraft.set(empresa);
      this.locales.set(locales);
      this.series.set(series);
      if (locales.length > 0) {
        this.nuevaSerieLocalId.set(locales[0].idLocal);
      }
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar la configuración fiscal SUNAT.'));
    }
  }

  protected actualizarCampoFiscal<K extends keyof CompanyFiscalConfig>(key: K, value: CompanyFiscalConfig[K]): void {
    this.fiscalDraft.update((prev) => ({ ...prev, [key]: value }));
    this.avisoGuardado.set('');
  }

  // Guardo los parámetros fiscales y de facturación SUNAT de la empresa
  protected async guardarConfiguracionFiscal(event: Event): Promise<void> {
    event.preventDefault();
    try {
      this.fiscalDraft.set(await this.configService.guardarEmpresa(this.fiscalDraft()));
      const mensaje = 'Configuración fiscal y parámetros SUNAT guardados correctamente.';
      this.avisoGuardado.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la configuración fiscal.'));
    }
  }

  // Registro una nueva serie de comprobantes electrónicos para el local seleccionado
  protected async agregarSerie(event: Event): Promise<void> {
    event.preventDefault();
    const codigo = this.nuevaSerieCodigo().trim().toUpperCase();
    if (!/^[FB][A-Z0-9]{3}$/.test(codigo)) {
      const aviso = 'La serie debe tener 4 caracteres y empezar con F o B.';
      this.avisoGuardado.set(aviso);
      this.notificacion.mostrarAviso(aviso);
      return;
    }

    const local =
      this.locales().find((b) => b.idLocal === Number(this.nuevaSerieLocalId())) ?? this.locales()[0];
    if (!local) return;

    const tipo = this.nuevaSerieTipo();
    const codigoSunat: SunatDocumentTypeCode =
      tipo === 'FAC' ? '01' : tipo === 'BOL' ? '03' : tipo === 'NCR' ? '07' : '08';

    try {
      await this.configService.agregarSerie({
        idLocal: local.idLocal,
        localNombre: local.descLocal,
        tipoDocumento: tipo,
        codigoSunat,
        serie: codigo,
        correlativoActual: 0,
        estado: 'ACT',
      });
      this.series.set(await this.configService.listarSeries());
      this.nuevaSerieCodigo.set('');
      const mensaje = `Serie ${codigo} agregada para ${local.descLocal}.`;
      this.avisoGuardado.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo agregar la serie de comprobantes.'));
    }
  }

  // Activo o desactivo una serie tributaria
  protected async cambiarEstadoSerie(idSerie: string): Promise<void> {
    try {
      await this.configService.cambiarEstadoSerie(idSerie);
      this.series.set(await this.configService.listarSeries());
      this.notificacion.mostrarExito('Estado de serie actualizado.');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar la serie.'));
    }
  }
}
