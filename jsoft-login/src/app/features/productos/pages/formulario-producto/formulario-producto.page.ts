import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { PieAuditoriaComponent } from '../../../../shared/components/pie-auditoria/pie-auditoria.component';
import {
  ConfiguracionService,
  OpcionCategoria,
  OpcionMarca,
} from '../../../configuracion/services/configuracion.service';
import { IgvAffectationCode } from '../../models/producto.model';
import { ProductosService } from '../../services/productos.service';

interface ProductoFormModel {
  codigoProducto: string;
  codigoExterno: string;
  descProducto: string;
  idCategoria: number;
  idMarca: number;
  unidadMedida: string;
  codigoUnidadSunat: string;
  afectacionIgv: IgvAffectationCode;
  precioCosto: number;
  precioVenta: number;
  stockActual: number;
  stockMinimo: number;
}

const FORMULARIO_VACIO: ProductoFormModel = {
  codigoProducto: '',
  codigoExterno: '',
  descProducto: '',
  idCategoria: 1,
  idMarca: 1,
  unidadMedida: 'UND',
  codigoUnidadSunat: 'NIU',
  afectacionIgv: '10',
  precioCosto: 100,
  precioVenta: 150,
  stockActual: 10,
  stockMinimo: 5,
};

// Página dedicada de creación y edición de productos (/productos/nuevo y /productos/editar/:id)
@Component({
  selector: 'app-formulario-producto-page',
  imports: [FormsModule, RouterLink, PieAuditoriaComponent],
  templateUrl: './formulario-producto.page.html',
})
export class FormularioProductoPage {
  private readonly productosService = inject(ProductosService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly idEdicion = signal<string | null>(null);
  protected readonly categorias = signal<OpcionCategoria[]>([]);
  protected readonly marcas = signal<OpcionMarca[]>([]);
  protected readonly form = signal<ProductoFormModel>({ ...FORMULARIO_VACIO });
  protected readonly guardando = signal(false);

  constructor() {
    const idParam = this.route.snapshot.paramMap.get('id');
    this.idEdicion.set(idParam);
    void this.cargarFormulario(idParam);
  }

  // Cargo los catálogos de categorías/marcas y, si estamos editando, recupero el producto por ID
  private async cargarFormulario(idProducto: string | null): Promise<void> {
    try {
      const [categorias, marcas] = await Promise.all([
        this.configuracionService.listarCategoriasOpciones(),
        this.configuracionService.listarMarcas(),
      ]);
      this.categorias.set(categorias);
      this.marcas.set(marcas);

      const idCatInicial = categorias[0]?.idCategoria ?? 1;
      const idMarcaInicial = marcas[0]?.idMarca ?? 1;

      if (!idProducto) {
        this.form.set({ ...FORMULARIO_VACIO, idCategoria: idCatInicial, idMarca: idMarcaInicial });
        return;
      }

      const p = await this.productosService.obtenerPorId(idProducto);
      if (!p) {
        this.notificacion.mostrarAviso('No se encontró el producto solicitado.');
        void this.router.navigateByUrl('/productos');
        return;
      }

      const catEncontrada =
        categorias.find((c) => c.idCategoria === p.idCategoria) ??
        categorias.find((c) => c.descCategoria.toLowerCase() === (p.categoriaPadre || '').toLowerCase());
      const marcaEncontrada =
        marcas.find((m) => m.idMarca === p.idMarca) ??
        marcas.find((m) => m.descMarca.toLowerCase() === (p.marca || '').toLowerCase());

      this.form.set({
        codigoProducto: p.codigoProducto,
        codigoExterno: p.codigoExterno || '',
        descProducto: p.descProducto,
        idCategoria: catEncontrada?.idCategoria ?? p.idCategoria ?? idCatInicial,
        idMarca: marcaEncontrada?.idMarca ?? p.idMarca ?? idMarcaInicial,
        unidadMedida: p.unidadMedida,
        codigoUnidadSunat: p.codigoUnidadSunat ?? 'NIU',
        afectacionIgv: p.afectacionIgv ?? '10',
        precioCosto: p.precioCosto,
        precioVenta: p.precioVenta,
        stockActual: p.stockActual,
        stockMinimo: p.stockMinimo,
      });
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el formulario de producto.'));
    }
  }

  // Actualizo un campo puntual del formulario
  protected actualizarCampo<K extends keyof ProductoFormModel>(key: K, value: ProductoFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el producto en SQL Server y regreso al listado
  protected async guardarProducto(event: Event): Promise<void> {
    event.preventDefault();
    if (this.guardando()) return;

    const f = this.form();
    const categoriaSel = this.categorias().find((c) => c.idCategoria === Number(f.idCategoria));
    const marcaSel = this.marcas().find((m) => m.idMarca === Number(f.idMarca));
    const eraEdicion = Boolean(this.idEdicion());

    this.guardando.set(true);
    try {
      await this.productosService.guardar({
        idProducto: this.idEdicion() ?? undefined,
        codigoProducto: f.codigoProducto.trim() || 'SKU-NEW',
        codigoExterno: f.codigoExterno.trim(),
        descProducto: f.descProducto.trim(),
        idCategoria: Number(f.idCategoria) || 1,
        categoriaPadre: categoriaSel?.descCategoria || 'Tecnología',
        idMarca: Number(f.idMarca) || 1,
        marca: marcaSel?.descMarca || 'Genérico',
        unidadMedida: f.unidadMedida.trim() || 'UND',
        codigoUnidadSunat: f.codigoUnidadSunat || 'NIU',
        afectacionIgv: f.afectacionIgv || '10',
        precioCosto: Number(f.precioCosto) || 0,
        precioVenta: Number(f.precioVenta) || 0,
        stockActual: Number(f.stockActual) || 0,
        stockMinimo: Number(f.stockMinimo) || 5,
      });

      this.notificacion.mostrarExito(
        eraEdicion ? `Producto ${f.descProducto} actualizado.` : `Producto ${f.descProducto} registrado.`,
      );
      await this.router.navigateByUrl('/productos');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el producto.'));
    } finally {
      this.guardando.set(false);
    }
  }
}
