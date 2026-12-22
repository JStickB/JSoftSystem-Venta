import { inject, Injectable } from '@angular/core';
import { ApiClientService } from '../../../core/services/api-client.service';
import { ClienteApiDto, CustomerRecord } from '../models/cliente.model';

// Servicio del módulo Clientes conectado directamente a /api/clientes en el backend .NET
@Injectable({ providedIn: 'root' })
export class ClientesService {
  private readonly api = inject(ApiClientService);

  // Listo todos los clientes registrados en SQL Server
  async listar(): Promise<CustomerRecord[]> {
    const raw = await this.api.get<ClienteApiDto[]>('/api/clientes');
    return raw.map((c) => this.mapearDesdeApi(c));
  }

  // Busco un cliente específico por su ID para cargarlo en el formulario de edición
  async obtenerPorId(idCliente: string): Promise<CustomerRecord | null> {
    const lista = await this.listar();
    return lista.find((c) => c.idCliente === idCliente) ?? null;
  }

  // Busco un cliente por tipo y número de documento (DNI/RUC) para agilizar el POS
  async buscarPorDocumento(tipoDocumento: string, numeroDocumento: string): Promise<CustomerRecord | null> {
    const cleanDoc = numeroDocumento.trim();
    try {
      const dto = await this.api.get<ClienteApiDto>('/api/clientes/buscar-documento', {
        tipoDocumento,
        numeroDocumento: cleanDoc,
      });
      return dto ? this.mapearDesdeApi(dto) : null;
    } catch {
      return null;
    }
  }

  // Registro un cliente nuevo (POST) o actualizo uno existente (PUT) en SQL Server
  async guardar(input: Omit<CustomerRecord, 'idCliente'> & { idCliente?: string }): Promise<CustomerRecord> {
    const body = {
      tiPersona: input.tipoPersona,
      tipoDocumento: input.tipoDocumento ?? (input.tipoPersona === 'JUR' ? 'RUC' : 'DNI'),
      numeroDocumento: input.numeroDocumento.trim(),
      primerNombre: input.primerNombre || null,
      segundoNombre: input.segundoNombre || null,
      primerApellido: input.primerApellido || null,
      segundoApellido: input.segundoApellido || null,
      descRazonSocial: input.tipoPersona === 'JUR' ? input.razonSocial.trim() : null,
      descMail: input.correo || null,
      idDistrito: input.idDistrito ?? 1,
      descDireccion: input.direccion || null,
      feNacimiento: input.fechaNacimiento || null,
      opSexo: input.sexo || null,
      nombreContacto: input.nombreContacto || null,
      numeroTelefonoContacto: input.telefono || null,
      descDireccionContacto: input.direccionContacto || null,
    };

    if (input.idCliente && this.esGuid(input.idCliente)) {
      await this.api.put(`/api/clientes/${encodeURIComponent(input.idCliente)}`, body);
      return { ...input, idCliente: input.idCliente };
    }

    const res = await this.api.post<{ idCliente?: string } | string>('/api/clientes', body);
    const idNuevo = typeof res === 'string' ? res : (res?.idCliente ?? '');
    return { ...input, idCliente: idNuevo, estado: 'ACT' };
  }

  // Cambio el estado activo/inactivo del cliente en SQL Server
  async cambiarEstado(idCliente: string, nuevoEstado: 'ACT' | 'INA'): Promise<void> {
    await this.api.patch(`/api/clientes/${encodeURIComponent(idCliente)}/estado`, {
      tiEstado: nuevoEstado,
    });
  }

  // Inactivo lógicamente el cliente en SQL Server
  async eliminar(idCliente: string): Promise<void> {
    await this.cambiarEstado(idCliente, 'INA');
  }

  private mapearDesdeApi(c: ClienteApiDto): CustomerRecord {
    return {
      idCliente: c.idCliente,
      codigoCliente: c.coCliente,
      tipoPersona: c.tiPersona === 'JUR' ? 'JUR' : 'NAT',
      tipoDocumento: c.tipoDocumento === 'RUC' || c.tipoDocumento === 'CE' ? c.tipoDocumento : 'DNI',
      numeroDocumento: c.numeroDocumento,
      primerNombre: c.primerNombre || '',
      segundoNombre: c.segundoNombre || '',
      primerApellido: c.primerApellido || '',
      segundoApellido: c.segundoApellido || '',
      razonSocial: c.descRazonSocial || c.nombreCompleto,
      correo: c.descMail || '',
      idDistrito: c.idDistrito,
      distrito: c.descDistrito || `Ubigeo ${c.idDistrito}`,
      direccion: c.descDireccion || '',
      fechaNacimiento: c.feNacimiento ? c.feNacimiento.slice(0, 10) : '',
      sexo: c.opSexo === 'M' || c.opSexo === 'F' ? c.opSexo : '',
      nombreContacto: c.nombreContacto || '',
      telefono: c.numeroTelefonoContacto || '',
      direccionContacto: c.descDireccionContacto || '',
      estado: c.tiEstado === 'INA' ? 'INA' : 'ACT',
    };
  }

  private esGuid(value: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
  }
}
