import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ProductInventoryItem, ProductoApiDto } from '../models/producto.model';

// Servicio del módulo Productos conectado directamente a /api/productos en el backend .NET
@Injectable({ providedIn: 'root' })
export class ProductosService {
  private readonly api = inject(ApiClientService);

  // Consulto el catálogo completo de productos y stock desde SQL Server
  async listar(): Promise<ProductInventoryItem[]> {
    const raw = await this.api.get<ProductoApiDto[]>('/api/productos');
    return raw.map((p) => this.mapearDesdeApi(p));
  }

  // Busco un producto específico por su ID para cargarlo en el formulario de edición
  async obtenerPorId(idProducto: string): Promise<ProductInventoryItem | null> {
    const lista = await this.listar();
    return lista.find((p) => p.idProducto === idProducto) ?? null;
  }

  // Registro un producto nuevo (POST) o actualizo uno existente (PUT)
  async guardar(
    input: Partial<ProductInventoryItem> & { idProducto?: string },
  ): Promise<ProductInventoryItem> {
    const body = {
      codigoProducto: input.codigoProducto?.trim() || 'SKU-NEW',
      codigoBarraProducto: input.codigoBarra?.trim() || null,
      codigoExternoProducto: input.codigoExterno?.trim() || null,
      descProducto: input.descProducto?.trim() || 'Nuevo producto',
      idCategoria: input.idCategoria ?? 1,
      coUnidadMedida: input.unidadMedida?.trim() || 'UND',
      idMarca: input.idMarca ?? 1,
      coMoneda: 'PEN',
      codigoAfectacionIgv: input.afectacionIgv ?? '10',
      importePrecioVenta: Number(input.precioVenta ?? 0),
      importePrecioCosto: Number(input.precioCosto ?? 0),
      idAlmacenInicial: 1,
      stockInicial: Number(input.stockActual ?? 0),
      stockMinimo: Number(input.stockMinimo ?? 5),
    };

    if (input.idProducto && this.esGuid(input.idProducto)) {
      await this.api.put(`/api/productos/${encodeURIComponent(input.idProducto)}`, body);
      return { ...(input as ProductInventoryItem), idProducto: input.idProducto };
    }

    await this.api.post('/api/productos', body);
    return input as ProductInventoryItem;
  }

  // Cambio el estado activo/inactivo del producto en SQL Server
  async cambiarEstado(idProducto: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    await this.api.patch(`/api/productos/${encodeURIComponent(idProducto)}/estado`, {
      tiEstado: nuevoEstado,
    });
  }

  // Inactivo lógicamente el producto en SQL Server
  async eliminar(idProducto: string): Promise<void> {
    await this.cambiarEstado(idProducto, 'INA');
  }

  private mapearDesdeApi(p: ProductoApiDto): ProductInventoryItem {
    return {
      idProducto: p.idProducto,
      codigoProducto: p.codigoProducto || 'SKU',
      codigoBarra: p.codigoBarraProducto || '',
      codigoExterno: p.codigoExternoProducto || '',
      descProducto: p.descProducto || 'Producto sin nombre',
      idCategoria: p.idCategoria,
      categoriaPadre: p.descCategoria || 'General',
      categoriaHija: p.descCategoria || 'General',
      idMarca: p.idMarca,
      marca: p.descMarca || 'Genérico',
      unidadMedida: p.coUnidadMedida || 'UND',
      codigoUnidadSunat: p.codigoSunatUnidad || 'NIU',
      afectacionIgv: p.codigoAfectacionIgv === '20' || p.codigoAfectacionIgv === '30' ? p.codigoAfectacionIgv : '10',
      tallaOEspecificacion: p.numeroTalla || 'Estándar',
      color: p.descColor || 'Estándar',
      precioVenta: Number(p.importePrecioVenta ?? 0),
      precioCosto: Number(p.importePrecioCosto ?? 0),
      idLocal: 1,
      idAlmacen: 1,
      stockActual: Number(p.stockTotal ?? 0),
      stockMinimo: Number(p.stockMinimoTotal ?? 5),
      estado: p.tiEstado === 'INA' ? 'INA' : 'ACT',
    };
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
