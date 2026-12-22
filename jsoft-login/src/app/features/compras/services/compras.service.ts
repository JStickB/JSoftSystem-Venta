import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { OrdenCompraApiDto, PurchaseOrderRecord } from '../models/compra.model';

// Servicio del módulo Compras conectado directamente a /api/compras en el backend .NET
@Injectable({ providedIn: 'root' })
export class ComprasService {
  private readonly api = inject(ApiClientService);

  // Listo las órdenes de compra registradas en SQL Server
  async listar(): Promise<PurchaseOrderRecord[]> {
    const raw = await this.api.get<OrdenCompraApiDto[]>('/api/compras');
    return raw.map((po) => ({
      idOrdenCompra: po.idOrdenCompra,
      numeroDocumento: po.numeroDocumento || '',
      proveedorNombre: po.proveedorNombre || 'Proveedor',
      proveedorRuc: po.proveedorRuc || '',
      contactoNombre: '',
      contactoTelefono: '',
      distrito: '',
      idLocal: po.idLocal ?? 1,
      almacenNombre: po.descAlmacen || 'Almacén Central',
      fechaEmision: (po.fechaEmision || '').slice(0, 10),
      tipoPago: po.descTipoPago || 'Contado',
      subTotal: Number(po.importeSubxTotal),
      igv: Number(po.importeIgvx),
      descuento: Number(po.importeDescuento),
      total: Number(po.importeTotal),
      estado: po.tiEstado === 'REC' ? 'REC' : po.tiEstado === 'APR' ? 'APR' : 'PEN',
      itemsCount: 1,
    }));
  }
}
