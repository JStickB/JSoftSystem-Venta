import { Component, signal } from '@angular/core';
import { TabCategoriasComponent } from '../../components/tab-categorias/tab-categorias.component';
import { TabFacturacionSunatComponent } from '../../components/tab-facturacion-sunat/tab-facturacion-sunat.component';
import { TabLocalesComponent } from '../../components/tab-locales/tab-locales.component';
import { TabMediosPagoComponent } from '../../components/tab-medios-pago/tab-medios-pago.component';

// Contenedor principal del módulo Configuración: coordina las 4 pestañas independientes
@Component({
  selector: 'app-configuracion-maestros-page',
  imports: [
    TabLocalesComponent,
    TabCategoriasComponent,
    TabMediosPagoComponent,
    TabFacturacionSunatComponent,
  ],
  templateUrl: './configuracion-maestros.page.html',
})
export class ConfiguracionMaestrosPage {
  protected readonly pestanaActiva = signal<'branches' | 'categories' | 'payments' | 'fiscal'>('branches');
}
