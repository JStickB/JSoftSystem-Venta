import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ProductInventoryItem } from '../../productos/models/producto.model';
import { KardexApiDto, KardexMovement } from '../models/inventario.model';

// Servicio del módulo Inventario y Kardex conectado directamente a /api/inventario en el backend .NET
@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly api = inject(ApiClientService);

  // Consulto los movimientos valorizados de Kardex desde SQL Server
  async listarKardex(): Promise<KardexMovement[]> {
    const raw = await this.api.get<KardexApiDto[]>('/api/inventario/kardex');
    return raw.map((k) => ({
      idKardex: k.idKardex,
      idLocal: k.idLocal ?? 1,
      localNombre: k.descLocal || 'Sede Central',
      idProducto: k.idProducto || '',
      productoDesc: k.descProducto || 'Producto',
      tipoKardex: k.tipoKardex === 'E' ? 'E' : k.tipoKardex === 'A' ? 'A' : 'S',
      motivo: k.descMotivo || 'Movimiento de inventario',
      tipoDocumento: k.tipoDocumento,
      numeroDocumento: k.numeroDocumento || '',
      fechaMovimiento: (k.feMovimiento || '').replace('T', ' ').slice(0, 16),
      cantidad: k.numeroCantidad,
      precioCosto: Number(k.importePrecioCosto),
      precioTotal: Number(k.importePrecioTotal),
      existenciaResultante: k.localCantidadExistencia,
    }));
  }

  // Registro un ingreso de reposición en SQL Server (actualiza stock e inserta en Kardex)
  async registrarReposicion(product: ProductInventoryItem, cantidad = 8): Promise<void> {
    await this.api.post('/api/inventario/ajustes', {
      idLocal: product.idLocal || 1,
      idAlmacen: product.idAlmacen || 1,
      idProducto: product.idProducto,
      tipoKardex: 'E',
      cantidad,
      numeroDocumento: `REP-${Date.now().toString().slice(-6)}`,
      observacion: 'Reposición rápida desde control de inventario',
    });
  }
}
