import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { ConfiguracionService } from '../../../configuracion/services/configuracion.service';
import { InstallmentRecord, PaymentTransaction } from '../../models/cobranza.model';
import { CobranzasService } from '../../services/cobranzas.service';

// Página del módulo Cobranzas y Cuotas: llama directamente a CobranzasService
@Component({
  selector: 'app-lista-cobranzas-page',
  imports: [CurrencyPipe, FormsModule, PaginadorComponent],
  templateUrl: './lista-cobranzas.page.html',
})
export class ListaCobranzasPage {
  private readonly cobranzasService = inject(CobranzasService);
  protected readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);

  readonly tamanoPagina = 10;

  protected readonly installments = signal<InstallmentRecord[]>([]);
  protected readonly payments = signal<PaymentTransaction[]>([]);
  protected readonly selectedPayMethodId = signal<number>(1);
  protected readonly liveAnnouncement = signal('');
  protected readonly paginaPagos = signal(1);

  // Calculo paginación de 10 filas para la bitácora de ingresos/pagos
  protected readonly totalPaginasPagos = computed(() =>
    Math.max(1, Math.ceil(this.payments().length / this.tamanoPagina)),
  );

  protected readonly pagosPaginados = computed(() => {
    const pagina = Math.min(this.paginaPagos(), this.totalPaginasPagos());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.payments().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoPagos = computed(() => {
    const total = this.payments().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaPagos(), this.totalPaginasPagos());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.loadData();
  }

  // Cargo cuotas pendientes/pagadas y la bitácora de ingresos
  protected async loadData(): Promise<void> {
    try {
      const [cuotas, pagos] = await Promise.all([
        this.cobranzasService.listarCuotas(),
        this.cobranzasService.listarPagos(),
      ]);
      this.installments.set(cuotas);
      this.payments.set(pagos);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar la información de cobranzas.'));
    }
  }

  // Navego a la página indicada de la bitácora de pagos
  protected irAPaginaPagos(pagina: number): void {
    this.paginaPagos.set(Math.max(1, Math.min(pagina, this.totalPaginasPagos())));
  }

  // Registro el cobro de una cuota y muestro notificación del resultado
  protected async payInstallment(cuota: InstallmentRecord): Promise<void> {
    try {
      await this.cobranzasService.pagarCuota(
        cuota,
        this.selectedPayMethodId(),
        `OP-${Math.floor(100000 + Math.random() * 899999)}`,
      );
      await this.loadData();
      const mensaje = `Pago registrado para ${cuota.numeroComprobante} (Cuota #${cuota.numeroCuota}).`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo registrar el pago de la cuota.'));
    }
  }
}
