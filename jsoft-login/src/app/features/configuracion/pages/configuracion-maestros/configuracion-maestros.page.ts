import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { extractApiError } from '../../../../core/models/api-result.model';
import { NotificacionService } from '../../../../core/services/notificacion.service';
import { DocumentTypeCode, SunatDocumentTypeCode } from '../../../ventas/models/venta.model';
import {
  CategoryCatalogRecord,
  CompanyFiscalConfig,
  DocumentSeriesRecord,
  StoreBranch,
} from '../../models/configuracion.model';
import { ConfiguracionService } from '../../services/configuracion.service';

interface BranchFormModel {
  descLocal: string;
  descAlmacen: string;
  direccion: string;
  distrito: string;
}

interface CategoryFormModel {
  codigo: string;
  nombre: string;
  categoriaPadre: string;
  marcaPrincipal: string;
  unidadBase: string;
}

const EMPTY_BRANCH: BranchFormModel = {
  descLocal: '',
  descAlmacen: '',
  direccion: '',
  distrito: '',
};

const EMPTY_CATEGORY: CategoryFormModel = {
  codigo: '',
  nombre: '',
  categoriaPadre: 'Tecnología',
  marcaPrincipal: '',
  unidadBase: 'UND',
};

// Página tradicional del módulo Configuración: llama directamente a ConfiguracionService
@Component({
  selector: 'app-configuracion-maestros-page',
  imports: [FormsModule],
  templateUrl: './configuracion-maestros.page.html',
})
export class ConfiguracionMaestrosPage {
  protected readonly configService = inject(ConfiguracionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly branchDialogRef = viewChild<ElementRef<HTMLDialogElement>>('branchDialog');
  private readonly categoryDialogRef = viewChild<ElementRef<HTMLDialogElement>>('categoryDialog');

  readonly pageSize = 10;

  protected readonly activeTab = signal<'branches' | 'categories' | 'payments' | 'fiscal'>('branches');
  protected readonly liveAnnouncement = signal('');

  protected readonly branchesList = signal<StoreBranch[]>([]);
  protected readonly categories = signal<CategoryCatalogRecord[]>([]);
  protected readonly documentSeries = signal<DocumentSeriesRecord[]>([]);

  // --- Estado Locales y almacenes ---
  protected readonly branchSearch = signal('');
  protected readonly branchStatus = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly branchPage = signal(1);
  protected readonly editingBranchId = signal<number | null>(null);
  protected readonly branchForm = signal<BranchFormModel>({ ...EMPTY_BRANCH });

  protected readonly filteredBranches = computed(() => {
    const q = this.branchSearch().trim().toLowerCase();
    const st = this.branchStatus();
    return this.branchesList().filter((b) => {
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

  protected readonly branchTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredBranches().length / this.pageSize)),
  );

  protected readonly pagedBranches = computed(() => {
    const page = Math.min(this.branchPage(), this.branchTotalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredBranches().slice(start, start + this.pageSize);
  });

  // --- Estado Categorías y marcas ---
  protected readonly categorySearch = signal('');
  protected readonly categoryParentFilter = signal('ALL');
  protected readonly categoryStatus = signal<'ALL' | 'ACT' | 'INA'>('ALL');
  protected readonly categoryPage = signal(1);
  protected readonly editingCategoryId = signal<string | null>(null);
  protected readonly categoryForm = signal<CategoryFormModel>({ ...EMPTY_CATEGORY });

  protected readonly availableParentLines = computed(() =>
    Array.from(new Set(this.categories().map((c) => c.categoriaPadre).filter(Boolean))).sort(),
  );

  protected readonly filteredCategories = computed(() => {
    const q = this.categorySearch().trim().toLowerCase();
    const parent = this.categoryParentFilter();
    const st = this.categoryStatus();
    return this.categories().filter((c) => {
      if (st !== 'ALL' && c.estado !== st) return false;
      if (parent !== 'ALL' && c.categoriaPadre !== parent) return false;
      if (!q) return true;
      return (
        c.nombre.toLowerCase().includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        c.marcaPrincipal.toLowerCase().includes(q)
      );
    });
  });

  protected readonly categoryTotalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredCategories().length / this.pageSize)),
  );

  protected readonly pagedCategories = computed(() => {
    const page = Math.min(this.categoryPage(), this.categoryTotalPages());
    const start = (page - 1) * this.pageSize;
    return this.filteredCategories().slice(start, start + this.pageSize);
  });

  // --- Estado Facturación SUNAT ---
  protected readonly fiscalDraft = signal<CompanyFiscalConfig>(this.configService.obtenerEmpresaSincrono());
  protected readonly fiscalSavedNotice = signal('');
  protected readonly newSeriesLocalId = signal<number>(1);
  protected readonly newSeriesType = signal<DocumentTypeCode>('FAC');
  protected readonly newSeriesCode = signal('');

  constructor() {
    void this.loadAll();
  }

  protected async loadAll(): Promise<void> {
    const [empresa, locales, categorias, series] = await Promise.all([
      this.configService.obtenerEmpresa(),
      this.configService.listarLocales(),
      this.configService.listarCategorias(),
      this.configService.listarSeries(),
      this.configService.listarMediosPago(),
    ]);
    this.fiscalDraft.set(empresa);
    this.branchesList.set(locales);
    this.categories.set(categorias);
    this.documentSeries.set(series);
  }

  // --- Acciones Locales ---
  protected onBranchSearchChange(val: string): void {
    this.branchSearch.set(val);
    this.branchPage.set(1);
  }

  protected onBranchStatusChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.branchStatus.set(val);
    this.branchPage.set(1);
  }

  protected openBranchDialog(branch?: StoreBranch): void {
    if (branch) {
      this.editingBranchId.set(branch.idLocal);
      this.branchForm.set({
        descLocal: branch.descLocal,
        descAlmacen: branch.descAlmacen,
        direccion: branch.direccion,
        distrito: branch.distrito,
      });
    } else {
      this.editingBranchId.set(null);
      this.branchForm.set({ ...EMPTY_BRANCH });
    }
    setTimeout(() => {
      const dlg = this.branchDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeBranchDialog(): void {
    const dlg = this.branchDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  protected patchBranchForm<K extends keyof BranchFormModel>(key: K, value: BranchFormModel[K]): void {
    this.branchForm.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo el local/sucursal y recargo el listado con notificación
  protected async submitBranch(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.branchForm();
    try {
      await this.configService.guardarLocal({
        idLocal: this.editingBranchId() ?? undefined,
        descLocal: f.descLocal.trim(),
        descAlmacen: f.descAlmacen.trim(),
        direccion: f.direccion.trim(),
        distrito: f.distrito.trim() || 'Lima',
      });
      this.branchesList.set(await this.configService.listarLocales());
      this.closeBranchDialog();
      const mensaje = `Local ${f.descLocal} guardado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar el local.'));
    }
  }

  // Cambio el estado activo/inactivo del local
  protected async toggleBranchStatus(b: StoreBranch): Promise<void> {
    try {
      await this.configService.cambiarEstadoLocal(b.idLocal);
      this.branchesList.set(await this.configService.listarLocales());
      const mensaje = `Estado actualizado para ${b.descLocal}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado del local.'));
    }
  }

  // Elimino el local seleccionado
  protected async deleteBranch(b: StoreBranch): Promise<void> {
    try {
      await this.configService.eliminarLocal(b.idLocal);
      this.branchesList.set(await this.configService.listarLocales());
      const mensaje = `Local ${b.descLocal} eliminado.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar el local.'));
    }
  }

  // --- Acciones Categorías ---
  protected onCategorySearchChange(val: string): void {
    this.categorySearch.set(val);
    this.categoryPage.set(1);
  }

  protected onCategoryParentChange(val: string): void {
    this.categoryParentFilter.set(val);
    this.categoryPage.set(1);
  }

  protected onCategoryStatusChange(val: 'ALL' | 'ACT' | 'INA'): void {
    this.categoryStatus.set(val);
    this.categoryPage.set(1);
  }

  protected openCategoryDialog(cat?: CategoryCatalogRecord): void {
    if (cat) {
      this.editingCategoryId.set(cat.idCategoria);
      this.categoryForm.set({
        codigo: cat.codigo,
        nombre: cat.nombre,
        categoriaPadre: cat.categoriaPadre,
        marcaPrincipal: cat.marcaPrincipal,
        unidadBase: cat.unidadBase,
      });
    } else {
      this.editingCategoryId.set(null);
      this.categoryForm.set({ ...EMPTY_CATEGORY });
    }
    setTimeout(() => {
      const dlg = this.categoryDialogRef()?.nativeElement;
      if (dlg && !dlg.open) dlg.showModal();
    }, 0);
  }

  protected closeCategoryDialog(): void {
    const dlg = this.categoryDialogRef()?.nativeElement;
    if (dlg?.open) dlg.close();
  }

  protected patchCategoryForm<K extends keyof CategoryFormModel>(key: K, value: CategoryFormModel[K]): void {
    this.categoryForm.update((prev) => ({ ...prev, [key]: value }));
  }

  // Guardo la categoría nueva o editada y actualizo el listado
  protected async submitCategory(event: Event): Promise<void> {
    event.preventDefault();
    const f = this.categoryForm();
    try {
      await this.configService.guardarCategoria({
        idCategoria: this.editingCategoryId() ?? undefined,
        codigo: f.codigo.trim(),
        nombre: f.nombre.trim(),
        categoriaPadre: f.categoriaPadre.trim() || 'Tecnología',
        marcaPrincipal: f.marcaPrincipal.trim(),
        unidadBase: f.unidadBase.trim() || 'UND',
        estado: 'ACT',
      });
      this.categories.set(await this.configService.listarCategorias());
      this.closeCategoryDialog();
      const mensaje = `Categoría ${f.nombre} guardada.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la categoría.'));
    }
  }

  // Cambio el estado activo/inactivo de la categoría
  protected async toggleCategoryStatus(cat: CategoryCatalogRecord): Promise<void> {
    const nextStatus: 'ACT' | 'INA' = cat.estado === 'ACT' ? 'INA' : 'ACT';
    try {
      await this.configService.cambiarEstadoCategoria(cat.idCategoria, nextStatus);
      this.categories.set(await this.configService.listarCategorias());
      const mensaje = `Estado actualizado para ${cat.nombre}.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo cambiar el estado de la categoría.'));
    }
  }

  // Elimino la categoría seleccionada
  protected async deleteCategory(cat: CategoryCatalogRecord): Promise<void> {
    try {
      await this.configService.eliminarCategoria(cat.idCategoria);
      this.categories.set(await this.configService.listarCategorias());
      const mensaje = `Categoría ${cat.nombre} eliminada.`;
      this.liveAnnouncement.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo eliminar la categoría.'));
    }
  }

  // --- Acciones Facturación SUNAT ---
  protected updateFiscalField<K extends keyof CompanyFiscalConfig>(key: K, value: CompanyFiscalConfig[K]): void {
    this.fiscalDraft.update((prev) => ({ ...prev, [key]: value }));
    this.fiscalSavedNotice.set('');
  }

  // Guardo los parámetros fiscales y de facturación SUNAT de la empresa
  protected async saveFiscalConfig(event: Event): Promise<void> {
    event.preventDefault();
    try {
      this.fiscalDraft.set(await this.configService.guardarEmpresa(this.fiscalDraft()));
      const mensaje = 'Configuración fiscal y parámetros SUNAT guardados correctamente.';
      this.fiscalSavedNotice.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo guardar la configuración fiscal.'));
    }
  }

  // Registro una nueva serie de comprobantes electrónicos para el local seleccionado
  protected async addDocumentSeries(event: Event): Promise<void> {
    event.preventDefault();
    const rawCode = this.newSeriesCode().trim().toUpperCase();
    if (!/^[FB][A-Z0-9]{3}$/.test(rawCode)) {
      const aviso = 'La serie debe tener 4 caracteres y empezar con F o B.';
      this.fiscalSavedNotice.set(aviso);
      this.notificacion.mostrarAviso(aviso);
      return;
    }
    const branch =
      this.branchesList().find((b) => b.idLocal === Number(this.newSeriesLocalId())) ??
      this.branchesList()[0];
    if (!branch) return;
    const tipo = this.newSeriesType();
    const codigoSunat: SunatDocumentTypeCode =
      tipo === 'FAC' ? '01' : tipo === 'BOL' ? '03' : tipo === 'NCR' ? '07' : '08';
    try {
      await this.configService.agregarSerie({
        idLocal: branch.idLocal,
        localNombre: branch.descLocal,
        tipoDocumento: tipo,
        codigoSunat,
        serie: rawCode,
        correlativoActual: 0,
        estado: 'ACT',
      });
      this.documentSeries.set(await this.configService.listarSeries());
      this.newSeriesCode.set('');
      const mensaje = `Serie ${rawCode} agregada para ${branch.descLocal}.`;
      this.fiscalSavedNotice.set(mensaje);
      this.notificacion.mostrarExito(mensaje);
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo agregar la serie de comprobantes.'));
    }
  }

  // Activo o inactivo una serie de comprobantes
  protected async toggleSeriesStatus(idSerie: string): Promise<void> {
    try {
      await this.configService.cambiarEstadoSerie(idSerie);
      this.documentSeries.set(await this.configService.listarSeries());
      this.notificacion.mostrarExito('Estado de serie actualizado.');
    } catch (err) {
      this.notificacion.mostrarError(extractApiError(err, 'No se pudo actualizar la serie.'));
    }
  }
}
