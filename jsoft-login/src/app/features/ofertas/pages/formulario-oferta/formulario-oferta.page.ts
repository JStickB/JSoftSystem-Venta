import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PieAuditoriaComponent } from '../../../../shared/components/pie-auditoria/pie-auditoria.component';
import { ProductInventoryItem } from '../../../productos/models/producto.model';
import { ProductosService } from '../../../productos/services/productos.service';
import { OfertasService } from '../../services/ofertas.service';

interface OfertaFormModel {
  nombreOferta: string;
  idProducto: string;
  productoCodigo: string;
  productoNombre: string;
  porcentajeDescuento: number;
  cantidadMinima: number;
  fechaInicio: string;
  fechaFin: string;
}

const FORMULARIO_VACIO: OfertaFormModel = {
  nombreOferta: '',
  idProducto: '',
  productoCodigo: '',
  productoNombre: '',
  porcentajeDescuento: 5,
  cantidadMinima: 1,
  fechaInicio: '2026-12-01',
  fechaFin: '2026-12-31',
};

// Página dedicada de creación y edición de ofertas (/ofertas/nuevo y /ofertas/editar/:id)
// Incluye buscador con autocompletado (máx. 10 coincidencias con debounce) para soportar cientos de productos
@Component({
  selector: 'app-formulario-oferta-page',
  imports: [CurrencyPipe, FormsModule, RouterLink, PieAuditoriaComponent],
  templateUrl: './formulario-oferta.page.html',
})
export class FormularioOfertaPage {
  private readonly ofertasService = inject(OfertasService);
  private readonly productosService = inject(ProductosService);
  private readonly notificacion = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly idEdicion = signal<string | null>(null);
  protected readonly form = signal<OfertaFormModel>({ ...FORMULARIO_VACIO });
  protected readonly guardando = signal(false);

  // Estado del buscador con autocompletado (debounce de 250ms, máximo 10 resultados visibles)
  protected readonly catalogoProductos = signal<ProductInventoryItem[]>([]);
  protected readonly textoBusqueda = signal('');
  protected readonly terminoFiltrado = signal('');
  protected readonly mostrarSugerencias = signal(false);
  private temporizadorBusqueda: ReturnType<typeof setTimeout> | undefined;

  // Filtro en vivo por SKU, nombre, código de barras o marca devolviendo máximo 10 resultados
  protected readonly productosSugeridos = computed(() => {
    const q = this.terminoFiltrado().trim().toLowerCase();
    const lista = this.catalogoProductos();
    if (!q) return lista.slice(0, 10);
    return lista
      .filter(
        (p) =>
          p.descProducto.toLowerCase().includes(q) ||
          p.codigoProducto.toLowerCase().includes(q) ||
          p.codigoBarra.toLowerCase().includes(q) ||
          p.marca.toLowerCase().includes(q),
      )
      .slice(0, 10);
  });

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.idEdicion.set(idParam);
    void this.cargarDatosIniciales(idParam);

    this.destroyRef.onDestroy(() => {
      if (this.temporizadorBusqueda) clearTimeout(this.temporizadorBusqueda);
    });
  }

  // Cargo el catálogo de productos para el autocompletado y, si es edición, la oferta seleccionada
  private async cargarDatosIniciales(idOferta: string | null): Promise<void> {
    try {
      const [productos, oferta] = await Promise.all([
        this.productosService.listar(),
        idOferta ? this.ofertasService.obtenerPorId(idOferta) : Promise.resolve(null),
      ]);
      this.catalogoProductos.set(productos);

      if (idOferta && !oferta) {
        this.notificacion.mostrarAviso('No se encontró la oferta solicitada.');
        void this.router.navigateByUrl('/ofertas');
        return;
      }

      if (oferta) {
        const prodMatch =
          productos.find((p) => p.idProducto === oferta.idProducto) ??
          productos.find((p) => p.codigoProducto === oferta.productoCodigo);

        this.form.set({
          nombreOferta: oferta.nombreOferta,
          idProducto: prodMatch?.idProducto ?? oferta.idProducto ?? '',
          productoCodigo: prodMatch?.codigoProducto ?? oferta.productoCodigo,
          productoNombre: prodMatch?.descProducto ?? oferta.productoNombre,
          porcentajeDescuento: oferta.porcentajeDescuento,
          cantidadMinima: oferta.cantidadMinima,
          fechaInicio: oferta.fechaInicio,
          fechaFin: oferta.fechaFin,
        });
      }
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el formulario de oferta.'));
    }
  }

  // Aplico un debounce de 250ms al escribir en el buscador de productos
  protected alEscribirBusqueda(valor: string): void {
    this.textoBusqueda.set(valor);
    this.mostrarSugerencias.set(true);
    if (this.temporizadorBusqueda) clearTimeout(this.temporizadorBusqueda);
    this.temporizadorBusqueda = setTimeout(() => {
      this.terminoFiltrado.set(valor);
    }, 250);
  }

  // Selecciono un producto de la lista desplegable y lo vinculo por su ID real
  protected seleccionarProducto(prod: ProductInventoryItem): void {
    this.form.update((prev) => ({
      ...prev,
      idProducto: prod.idProducto,
      productoCodigo: prod.codigoProducto,
      productoNombre: prod.descProducto,
    }));
    this.textoBusqueda.set('');
    this.terminoFiltrado.set('');
    this.mostrarSugerencias.set(false);
  }

  // Limpio el producto actualmente seleccionado para buscar otro
  protected quitarProductoSeleccionado(): void {
    this.form.update((prev) => ({
      ...prev,
      idProducto: '',
      productoCodigo: '',
      productoNombre: '',
    }));
  }

  // Cierro el desplegable con una pequeña pausa para permitir el clic sobre una opción
  protected cerrarSugerenciasConPausa(): void {
    setTimeout(() => this.mostrarSugerencias.set(false), 180);
  }

  // Actualizo un campo puntual del formulario
  protected actualizarCampo<K extends keyof OfertaFormModel>(key: K, value: OfertaFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo la oferta en SQL Server validando que tenga un producto real seleccionado
  protected async guardarOferta(event: Event): Promise<void> {
    event.preventDefault();
    if (this.guardando()) return;

    const f = this.form();
    if (!f.idProducto) {
      this.notificacion.mostrarAviso('Busca y selecciona un producto del catálogo para aplicar la oferta.');
      return;
    }

    const eraEdicion = Boolean(this.idEdicion());
    this.guardando.set(true);
    try {
      await this.ofertasService.guardar({
        idOferta: this.idEdicion() ?? undefined,
        codigoOferta: '',
        nombreOferta: f.nombreOferta.trim(),
        idProducto: f.idProducto,
        productoCodigo: f.productoCodigo.trim(),
        productoNombre: f.productoNombre.trim(),
        porcentajeDescuento: Number(f.porcentajeDescuento) || 5,
        cantidadMinima: Number(f.cantidadMinima) || 1,
        fechaInicio: f.fechaInicio || '2026-12-01',
        fechaFin: f.fechaFin || '2026-12-31',
        estado: 'ACT',
      });

      this.notificacion.mostrarExito(
        eraEdicion ? `Oferta ${f.nombreOferta} actualizada.` : `Oferta ${f.nombreOferta} registrada.`,
      );
      await this.router.navigateByUrl('/ofertas');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la oferta.'));
    } finally {
      this.guardando.set(false);
    }
  }
}
