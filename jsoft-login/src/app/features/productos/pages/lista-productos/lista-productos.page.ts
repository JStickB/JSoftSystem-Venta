import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../../core/auth/auth.service';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import {
  ConfiguracionService,
  OpcionCategoria,
  OpcionMarca,
} from '../../../configuracion/services/configuracion.service';
import { IgvAffectationCode, ProductInventoryItem } from '../../models/producto.model';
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

const EMPTY_FORM: ProductoFormModel = {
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

// Página tradicional del módulo Productos: llama directamente a ProductosService
@Component({
  selector: 'app-lista-productos-page',
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './lista-productos.page.html',
})
export class ListaProductosPage {
  private readonly productosService = inject(ProductosService);
  private readonly configuracionService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly authService = inject(AuthService);
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  readonly pageSize = 10;

  protected readonly products = signal<ProductInventoryItem[]>([]);
  protected readonly categorias = signal<OpcionCategoria[]>([]);
  protected readonly marcas = signal<OpcionMarca[]>([]);
  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly editingId = signal<string | null>(null);
  protected readonly form = signal<ProductoFormModel>({ ...EMPTY_FORM });
  protected readonly pendingDelete = signal<ProductInventoryItem | null>(null);
  protected readonly liveAnnouncement = signal('');

  protected readonly searchQuery = signal('');
  protected readonly categoryFilter = signal('ALL');
  protected readonly brandFilter = signal('ALL');
  protected readonly statusFilter = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly currentPage = signal(1);

  protected readonly availableCategories = computed(() =>
    Array.from(new Set(this.products().map((p) => p.categoriaPadre).filter(Boolean))).sort(),
  );

  protected readonly availableBrands = computed(() =>
    Array.from(new Set(this.products().map((p) => p.marca).filter(Boolean))).sort(),
  );

  protected readonly filteredProducts = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const cat = this.categoryFilter();
    const brand = this.brandFilter();
    const st = this.statusFilter();

    return this.products().filter((p) => {
      const estado = p.estado ?? 'ACT';
      if (st !== 'ALL' && estado !== st) return false;
      if (cat !== 'ALL' && p.categoriaPadre !== cat) return false;
      if (brand !== 'ALL' && p.marca !== brand) return false;
      if (!q) return true;
      return (
        p.descProducto.toLowerCase().includes(q) ||
        p.codigoProducto.toLowerCase().includes(q) ||
        p.marca.toLowerCase().includes(q)
      );
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.pageSize)),
  );

  protected readonly pagedProducts = computed(() => {
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredProducts().slice(start, start + this.pageSize);
  });

  protected readonly pageRangeLabel = computed(() => {
    const total = this.filteredProducts().length;
    if (total === 0) return '0';
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * this.pageSize + 1;
    const end = Math.min(page * this.pageSize, total);
    return `${start}–${end}`;
  });

  constructor() {
    void this.cargarDatosIniciales();
  }

  // Cargo los productos junto con los catálogos de categorías y marcas para los combos del formulario
  protected async cargarDatosIniciales(): Promise<void> {
    try {
      const [productos, categorias, marcas] = await Promise.all([
        this.productosService.listar(),
        this.configuracionService.listarCategoriasOpciones(),
        this.configuracionService.listarMarcas(),
      ]);
      this.products.set(productos);
      this.categorias.set(categorias);
      this.marcas.set(marcas);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cargar el catálogo de productos.'));
    }
  }

  // Recargo únicamente la tabla de productos después de guardar, cambiar estado o eliminar
  protected async loadProducts(): Promise<void> {
    this.products.set(await this.productosService.listar());
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onCategoryFilterChange(val: string): void {
    this.categoryFilter.set(val);
    this.currentPage.set(1);
  }

  protected onBrandFilterChange(val: string): void {
    this.brandFilter.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    this.currentPage.set(Math.max(1, Math.min(page, this.totalPages())));
  }

  // Abro el formulario vacío para registrar un nuevo producto
  protected openCreateForm(): void {
    const idCategoriaInicial = this.categorias()[0]?.idCategoria ?? 1;
    const idMarcaInicial = this.marcas()[0]?.idMarca ?? 1;
    this.editingId.set(null);
    this.form.set({ ...EMPTY_FORM, idCategoria: idCategoriaInicial, idMarca: idMarcaInicial });
    this.viewMode.set('form');
  }

  // Cargo el producto elegido en el formulario enlazando sus IDs de categoría y marca
  protected openEditForm(p: ProductInventoryItem): void {
    const catEncontrada =
      this.categorias().find((c) => c.idCategoria === p.idCategoria) ??
      this.categorias().find(
        (c) =>
          c.descCategoria.toLowerCase() === (p.categoriaPadre || '').toLowerCase() ||
          c.descCategoria.toLowerCase() === (p.categoriaHija || '').toLowerCase(),
      );
    const marcaEncontrada =
      this.marcas().find((m) => m.idMarca === p.idMarca) ??
      this.marcas().find((m) => m.descMarca.toLowerCase() === (p.marca || '').toLowerCase());

    this.editingId.set(p.idProducto);
    this.form.set({
      codigoProducto: p.codigoProducto,
      codigoExterno: p.codigoExterno || '',
      descProducto: p.descProducto,
      idCategoria: catEncontrada?.idCategoria ?? p.idCategoria ?? this.categorias()[0]?.idCategoria ?? 1,
      idMarca: marcaEncontrada?.idMarca ?? p.idMarca ?? this.marcas()[0]?.idMarca ?? 1,
      unidadMedida: p.unidadMedida,
      codigoUnidadSunat: p.codigoUnidadSunat ?? 'NIU',
      afectacionIgv: p.afectacionIgv ?? '10',
      precioCosto: p.precioCosto,
      precioVenta: p.precioVenta,
      stockActual: p.stockActual,
      stockMinimo: p.stockMinimo,
    });
    this.viewMode.set('form');
  }

  protected patchForm<K extends keyof ProductoFormModel>(key: K, value: ProductoFormModel[K]): void {
    this.form.update((prev) => ({ ...prev, [key]: value }));
  }

  protected cancelForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  // Guardo el producto nuevo o editado enviando los IDs reales de categoría y marca
  protected async submitForm(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.form();
    const categoriaSel = this.categorias().find((c) => c.idCategoria === Number(f.idCategoria));
    const marcaSel = this.marcas().find((m) => m.idMarca === Number(f.idMarca));
    const eraEdicion = Boolean(this.editingId());

    try {
      await this.productosService.guardar({
        idProducto: this.editingId() ?? undefined,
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

      await this.loadProducts();
      const mensaje = eraEdicion
        ? `Producto ${f.descProducto} actualizado.`
        : `Producto ${f.descProducto} registrado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
      this.viewMode.set('list');
      this.editingId.set(null);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el producto.'));
    }
  }

  // Activo o inactivo el producto en el catálogo
  protected async toggleStatus(p: ProductInventoryItem): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = (p.estado ?? 'ACT') === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.productosService.cambiarEstado(p.idProducto, nextStatus);
      await this.loadProducts();
      const mensaje = `Estado actualizado para ${p.descProducto}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del producto.'));
    }
  }

  protected confirmDelete(p: ProductInventoryItem): void {
    this.pendingDelete.set(p);
    setTimeout(() => {
      const dlg = this.deleteDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeDeleteDialog(): void {
    const dlg = this.deleteDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
    this.pendingDelete.set(null);
  }

  // Elimino el producto confirmado desde el modal
  protected async executeDelete(): Promise<void> {
    const target = this.pendingDelete();
    if (!target) return;
    try {
      await this.productosService.eliminar(target.idProducto);
      await this.loadProducts();
      this.closeDeleteDialog();
      const mensaje = `Producto ${target.descProducto} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el producto.'));
    }
  }
}
