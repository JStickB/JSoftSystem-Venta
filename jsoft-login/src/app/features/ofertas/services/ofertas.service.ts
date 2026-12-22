import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { OfertaApiDto, OfferRecord } from '../models/oferta.model';

// Servicio del módulo Ofertas conectado directamente a /api/ofertas en el backend .NET
@Injectable({ providedIn: 'root' })
export class OfertasService {
  private readonly api = inject(ApiClientService);

  // Listo todas las ofertas y campañas comerciales desde SQL Server
  async listar(): Promise<OfferRecord[]> {
    const raw = await this.api.get<OfertaApiDto[]>('/api/ofertas');
    return raw.map((o, idx) => {
      const firstProd = o.productos?.[0];
      return {
        idOferta: o.idOferta,
        codigoOferta: `OFE-${String(idx + 1).padStart(3, '0')}`,
        nombreOferta: o.descOferta || 'Campaña',
        idProducto: firstProd?.idProducto || '',
        productoCodigo: firstProd?.codigoProducto || '',
        productoNombre: firstProd?.descProducto || 'Varios productos',
        porcentajeDescuento: Number(firstProd?.porcentajeDescuento ?? 0),
        cantidadMinima: Number(firstProd?.cantidadMinima ?? 1),
        fechaInicio: (o.feInicio || '').slice(0, 10),
        fechaFin: (o.feFinal || '').slice(0, 10),
        estado: o.tiEstado === 'INA' ? 'INA' : 'ACT',
      };
    });
  }

  // Busco una oferta específica por su ID para cargarla en el formulario de edición
  async obtenerPorId(idOferta: string): Promise<OfferRecord | null> {
    const lista = await this.listar();
    return lista.find((o) => o.idOferta === idOferta) ?? null;
  }

  // Registro una oferta nueva (POST) o actualizo una existente (PUT) enviando el producto y descuento real
  async guardar(input: Omit<OfferRecord, 'idOferta'> & { idOferta?: string }): Promise<void> {
    const productos =
      input.idProducto && this.esGuid(input.idProducto)
        ? [
            {
              idProducto: input.idProducto,
              cantidadMinima: Math.max(1, Number(input.cantidadMinima) || 1),
              cantidadMaxima: 9999,
              porcentajeDescuento: Number(input.porcentajeDescuento) || 5,
              descObservacion: input.nombreOferta.trim(),
            },
          ]
        : [];

    const body = {
      descOferta: input.nombreOferta.trim(),
      feInicio: input.fechaInicio,
      feFinal: input.fechaFin,
      tiEstado: input.estado || 'ACT',
      productos,
    };
    if (input.idOferta && this.esGuid(input.idOferta)) {
      await this.api.put(`/api/ofertas/${encodeURIComponent(input.idOferta)}`, body);
    } else {
      await this.api.post('/api/ofertas', body);
    }
  }

  // Cambio el estado activo/inactivo de la oferta en SQL Server
  async cambiarEstado(idOferta: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    await this.api.patch(`/api/ofertas/${encodeURIComponent(idOferta)}/estado`, {
      tiEstado: nuevoEstado,
    });
  }

  // Inactivo lógicamente la oferta en SQL Server
  async eliminar(idOferta: string): Promise<void> {
    await this.cambiarEstado(idOferta, 'INA');
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
