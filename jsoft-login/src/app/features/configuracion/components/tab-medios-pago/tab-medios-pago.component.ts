import { Component, inject, signal } from '@angular/core';
import { PaymentMethodInfo } from '../../models/configuracion.model';
import { ConfiguracionService } from '../../services/configuracion.service';

// Subcomponente de la pestaña Medios de pago y moneda dentro de Configuración
@Component({
  selector: 'app-tab-medios-pago',
  templateUrl: './tab-medios-pago.component.html',
})
export class TabMediosPagoComponent {
  private readonly configService = inject(ConfiguracionService);
  protected readonly mediosPago = signal<PaymentMethodInfo[]>(this.configService.mediosPago);

  constructor() {
    void this.cargarMediosPago();
  }

  // Consulto los medios de pago activos desde GET /api/catalogos/medios-pago
  private async cargarMediosPago(): Promise<void> {
    this.mediosPago.set(await this.configService.listarMediosPago());
  }
}
