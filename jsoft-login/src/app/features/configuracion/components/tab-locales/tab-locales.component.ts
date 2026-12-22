import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { AccionesTablaComponent } from '../../../../shared/components/acciones-tabla/acciones-tabla.component';
import { AvatarInicialesComponent } from '../../../../shared/components/avatar-iniciales/avatar-iniciales.component';
import {
  CampoDetalleRegistro,
  DialogoDetalleComponent,
} from '../../../../shared/components/dialogo-detalle/dialogo-detalle.component';
import { PaginadorComponent } from '../../../../shared/components/paginador/paginador.component';
import { StoreBranch } from '../../models/configuracion.model';
import { ConfiguracionService } from '../../services/configuracion.service';

interface LocalFormModel {
  descLocal: string;
  descAlmacen: string;
  direccion: string;
  distrito: string;
}

const LOCAL_VACIO: LocalFormModel = {
  descLocal: '',
  descAlmacen: '',
  direccion: '',
  distrito: '',
};

// Subcomponente de la pestaña Locales y Almacenes dentro de Configuración
@Component({
  selector: 'app-tab-locales',
  imports: [
    FormsModule,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    DialogoDetalleComponent,
    PaginadorComponent,
  ],
  templateUrl: './tab-locales.component.html',
})
export class TabLocalesComponent {
  private readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly branchDialogRef = viewChild<ElementRef<HTMLDialogElement>>('branchDialog');
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  protected readonly registroDetalle = signal<StoreBranch | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const b = this.registroDetalle();
    if (!b) return [];
    return [
      { etiqueta: 'Almacén vinculado', valor: b.descAlmacen || '—' },
      { etiqueta: 'Dirección', valor: b.direccion || '—' },
      { etiqueta: 'Distrito / Ciudad', valor: b.distrito || '—' },
    ];
  });

  readonly tamanoPagina = 10;

  protected readonly locales = signal<StoreBranch[]>([]);
  protected readonly busqueda = signal('');
  protected readonly filtroEstado = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly paginaActual = signal(1);
  protected readonly idEdicion = signal<number | null>(null);
  protected readonly form = signal<LocalFormModel>({ ...LOCAL_VACIO });

  protected readonly localesFiltrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const st = this.filtroEstado();
    return this.locales().filter((b) => {
      const estado = b.estado ?? 'ACT';
      if (st !== 'ALL' && estado !== st) return false;
      if (!q) return true;
      return (
        b.descLocal.toLowerCase().includes(q) ||
        b.descAlmacen.toLowerCase().includes(q) ||
        b.distrito.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.localesFiltrados().length / this.tamanoPagina)),
  );

  protected readonly localesPaginados = computed(() => {
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.localesFiltrados().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoPagina = computed(() => {
    const total = this.localesFiltrados().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.cargarLocales();
  }

  // Consulto la lista de locales comerciales desde SQL Server
  protected async cargarLocales(): Promise<void> {
    try {
      this.locales.set(await this.configService.listarLocales());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar los locales.'));
    }
  }

  protected alCambiarBusqueda(val: string): void {
    this.busqueda.set(val);
    this.paginaActual.set(1);
  }

  protected alCambiarEstado(val: 'ALL' | 'ACT' | 'INA'): void {
    this.filtroEstado.set(val);
    this.paginaActual.set(1);
  }

  protected abrirModal(local?: StoreBranch): void {
    if (local) {
      this.idEdicion.set(local.idLocal);
      this.form.set({
        descLocal: local.descLocal,
        descAlmacen: local.descAlmacen,
        direccion: local.direccion,
        distrito: local.distrito,
      });
    } else {
      this.idEdicion.set(null);
      this.form.set({ ...LOCAL_VACIO });
    }
    setTimeout(() => {
      const dlg = this.branchDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected cerrarModal(): void {
    const dlg = this.branchDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  protected actualizarCampo<K extends keyof LocalFormModel>(key: K, value: LocalFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el local nuevo o editado y recargo la tabla
  protected async guardarLocal(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    try {
      await this.configService.guardarLocal({
        idLocal: this.idEdicion() ?? undefined,
        descLocal: f.descLocal.trim(),
        descAlmacen: f.descAlmacen.trim(),
        direccion: f.direccion.trim(),
        distrito: f.distrito.trim() || 'Lima',
      });
      await this.cargarLocales();
      this.cerrarModal();
      this.notificacion.mostrarExito(`Local ${f.descLocal} guardado.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el local.'));
    }
  }

  protected verDetalle(b: StoreBranch): void {
    this.registroDetalle.set(b);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected editarDesdeDetalle(): void {
    const b = this.registroDetalle();
    if (b) {
      this.abrirModal(b);
    }
  }

  // Cambio el estado activo/inactivo del local
  protected async cambiarEstado(b: StoreBranch): Promise<void> {
    try {
      await this.configService.cambiarEstadoLocal(b.idLocal);
      await this.cargarLocales();
      this.notificacion.mostrarExito(`Estado actualizado para ${b.descLocal}.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del local.'));
    }
  }

  // Elimino el local seleccionado
  protected async eliminarLocal(b: StoreBranch): Promise<void> {
    try {
      await this.configService.eliminarLocal(b.idLocal);
      await this.cargarLocales();
      this.notificacion.mostrarExito(`Local ${b.descLocal} eliminado.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el local.'));
    }
  }
}
