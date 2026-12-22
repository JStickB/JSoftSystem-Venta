import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ProveedorApiDto, SupplierRecord } from '../models/proveedor.model';

// Servicio del módulo Proveedores conectado directamente a /api/proveedores en el backend .NET
@Injectable({ providedIn: 'root' })
export class ProveedoresService {
  private readonly api = inject(ApiClientService);

  // Listo todos los proveedores desde SQL Server
  async listar(): Promise<SupplierRecord[]> {
    const raw = await this.api.get<ProveedorApiDto[]>('/api/proveedores');
    return raw.map((p, idx) => ({
      idProveedor: p.idProveedor,
      codigoProveedor: `PRV-${String(idx + 1).padStart(3, '0')}`,
      tipoPersona: p.tiPersona === 'NAT' ? 'NAT' : 'JUR',
      tipoDocumento: p.tipoDocumento === 'DNI' ? 'DNI' : 'RUC',
      ruc: p.numeroDocumento,
      primerNombre: p.primerNombre || '',
      primerApellido: p.primerApellido || '',
      razonSocial: p.descRazonSocial || p.nombreCompleto,
      correo: p.descMail || '',
      idDistrito: p.idDistrito,
      distrito: p.descDistrito || `Ubigeo ${p.idDistrito}`,
      direccion: p.descDireccion || '',
      contactoNombre: p.nombreContacto || p.nombreCompleto,
      contactoTelefono: p.numeroTelefonoContacto || '',
      contactoDireccion: p.descDireccionContacto || '',
      estado: p.tiEstado === 'INA' ? 'INA' : 'ACT',
    }));
  }

  // Busco un proveedor específico por su ID para cargarlo en el formulario de edición
  async obtenerPorId(idProveedor: string): Promise<SupplierRecord | null> {
    const lista = await this.listar();
    return lista.find((p) => p.idProveedor === idProveedor) ?? null;
  }

  // Registro un proveedor nuevo (POST) o actualizo uno existente (PUT)
  async guardar(input: Omit<SupplierRecord, 'idProveedor'> & { idProveedor?: string }): Promise<void> {
    const body = {
      tiPersona: input.tipoPersona ?? 'JUR',
      tipoDocumento: input.tipoDocumento ?? 'RUC',
      numeroDocumento: input.ruc.trim(),
      primerNombre: input.primerNombre || null,
      primerApellido: input.primerApellido || null,
      descRazonSocial: (input.tipoPersona ?? 'JUR') === 'JUR' ? input.razonSocial.trim() : null,
      descMail: input.correo || null,
      idDistrito: input.idDistrito ?? 1,
      descDireccion: input.direccion || null,
      nombreContacto: input.contactoNombre || null,
      numeroTelefonoContacto: input.contactoTelefono || null,
      descDireccionContacto: input.contactoDireccion || null,
    };

    if (input.idProveedor && this.esGuid(input.idProveedor)) {
      await this.api.put(`/api/proveedores/${encodeURIComponent(input.idProveedor)}`, body);
    } else {
      await this.api.post('/api/proveedores', body);
    }
  }

  // Cambio el estado activo/inactivo del proveedor en SQL Server
  async cambiarEstado(idProveedor: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    await this.api.patch(`/api/proveedores/${encodeURIComponent(idProveedor)}/estado`, {
      tiEstado: nuevoEstado,
    });
  }

  // Inactivo lógicamente el proveedor en SQL Server
  async eliminar(idProveedor: string): Promise<void> {
    await this.cambiarEstado(idProveedor, 'INA');
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
