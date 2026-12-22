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
import { CategoryCatalogRecord } from '../../models/configuracion.model';
import { ConfiguracionService } from '../../services/configuracion.service';

interface CategoriaFormModel {
  codigo: string;
  nombre: string;
  categoriaPadre: string;
  marcaPrincipal: string;
  unidadBase: string;
}

const CATEGORIA_VACIA: CategoriaFormModel = {
  codigo: '',
  nombre: '',
  categoriaPadre: 'Tecnología',
  marcaPrincipal: '',
  unidadBase: 'UND',
};

// Subcomponente de la pestaña Categorías y Marcas dentro de Configuración
@Component({
  selector: 'app-tab-categorias',
  imports: [
    FormsModule,
    AccionesTablaComponent,
    AvatarInicialesComponent,
    DialogoDetalleComponent,
    PaginadorComponent,
  ],
  templateUrl: './tab-categorias.component.html',
})
export class TabCategoriasComponent {
  private readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly categoryDialogRef = viewChild<ElementRef<HTMLDialogElement>>('categoryDialog');
  private readonly detailDialogRef = viewChild(DialogoDetalleComponent);

  protected readonly registroDetalle = signal<CategoryCatalogRecord | null>(null);
  protected readonly camposDetalle = computed<CampoDetalleRegistro[]>(() => {
    const cat = this.registroDetalle();
    if (!cat) return [];
    return [
      { etiqueta: 'Línea padre', valor: cat.categoriaPadre || '—' },
      { etiqueta: 'Marca principal', valor: cat.marcaPrincipal || '—' },
      { etiqueta: 'Unidad base', valor: cat.unidadBase || 'UND' },
    ];
  });

  readonly tamanoPagina = 10;

  protected readonly categorias = signal<CategoryCatalogRecord[]>([]);
  protected readonly busqueda = signal('');
  protected readonly filtroPadre = signal('ALL');
  protected readonly filtroEstado = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly paginaActual = signal(1);
  protected readonly idEdicion = signal<string | null>(null);
  protected readonly form = signal<CategoriaFormModel>({ ...CATEGORIA_VACIA });

  protected readonly lineasPadreDisponibles = computed(() =>
    Array.from(new Set(this.categorias().map((c) => c.categoriaPadre).filter(Boolean))).sort(),
  );

  protected readonly categoriasFiltradas = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const padre = this.filtroPadre();
    const st = this.filtroEstado();
    return this.categorias().filter((c) => {
      if (st !== 'ALL' && c.estado !== st) return false;
      if (padre !== 'ALL' && c.categoriaPadre !== padre) return false;
      if (!q) return true;
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        c.marcaPrincipal.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.categoriasFiltradas().length / this.tamanoPagina)),
  );

  protected readonly categoriasPaginadas = computed(() => {
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina;
    return this.categoriasFiltradas().slice(inicio, inicio + this.tamanoPagina);
  });

  protected readonly rangoPagina = computed(() => {
    const total = this.categoriasFiltradas().length;
    if (total === 0) return '0';
    const pagina = Math.min(this.paginaActual(), this.totalPaginas());
    const inicio = (pagina - 1) * this.tamanoPagina + 1;
    const fin = Math.min(pagina * this.tamanoPagina, total);
    return `${inicio}–${fin}`;
  });

  constructor() {
    void this.cargarCategorias();
  }

  // Consulto las categorías activas e inactivas desde SQL Server
  protected async cargarCategorias(): Promise<void> {
    try {
      this.categorias.set(await this.configService.listarCategorias());
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar las categorías.'));
    }
  }

  protected alCambiarBusqueda(val: string): void {
    this.busqueda.set(val);
    this.paginaActual.set(1);
  }

  protected alCambiarPadre(val: string): void {
    this.filtroPadre.set(val);
    this.paginaActual.set(1);
  }

  protected alCambiarEstado(val: 'ALL' | 'ACT' | 'INA'): void {
    this.filtroEstado.set(val);
    this.paginaActual.set(1);
  }

  protected abrirModal(cat?: CategoryCatalogRecord): void {
    if (cat) {
      this.idEdicion.set(cat.idCategoria);
      this.form.set({
        codigo: cat.codigo,
        nombre: cat.nombre,
        categoriaPadre: cat.categoriaPadre,
        marcaPrincipal: cat.marcaPrincipal,
        unidadBase: cat.unidadBase,
      });
    } else {
      this.idEdicion.set(null);
      this.form.set({ ...CATEGORIA_VACIA });
    }
    setTimeout(() => {
      const dlg = this.categoryDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected cerrarModal(): void {
    const dlg = this.categoryDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  protected actualizarCampo<K extends keyof CategoriaFormModel>(key: K, value: CategoriaFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo la categoría nueva o editada en SQL Server
  protected async guardarCategoria(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    try {
      await this.configService.guardarCategoria({
        idCategoria: this.idEdicion() ?? undefined,
        codigo: f.codigo.trim(),
        nombre: f.nombre.trim(),
        categoriaPadre: f.categoriaPadre.trim() || 'Tecnología',
        marcaPrincipal: f.marcaPrincipal.trim(),
        unidadBase: f.unidadBase.trim() || 'UND',
        estado: 'ACT',
      });
      await this.cargarCategorias();
      this.cerrarModal();
      this.notificacion.mostrarExito(`Categoría ${f.nombre} guardada.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la categoría.'));
    }
  }

  protected verDetalle(cat: CategoryCatalogRecord): void {
    this.registroDetalle.set(cat);
    setTimeout(() => this.detailDialogRef()?.abrir(), 0);
  }

  protected editarDesdeDetalle(): void {
    const cat = this.registroDetalle();
    if (cat) {
      this.abrirModal(cat);
    }
  }

  // Cambio el estado activo/inactivo de la categoría
  protected async cambiarEstado(cat: CategoryCatalogRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = cat.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.configService.cambiarEstadoCategoria(cat.idCategoria, nextStatus);
      await this.cargarCategorias();
      this.notificacion.mostrarExito(`Estado actualizado para ${cat.nombre}.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado de la categoría.'));
    }
  }

  // Inactivo lógicamente la categoría seleccionada
  protected async eliminarCategoria(cat: CategoryCatalogRecord): Promise<void> {
    try {
      await this.configService.eliminarCategoria(cat.idCategoria);
      await this.cargarCategorias();
      this.notificacion.mostrarExito(`Categoría ${cat.nombre} eliminada.`);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar la categoría.'));
    }
  }
}
