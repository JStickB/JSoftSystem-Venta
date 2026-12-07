export interface ModuleRow {
  id: string;
  module: string;
  category: string;
  owner: string;
  latencyMs: number;
  status: 'Activo' | 'Revisión' | 'Mantenimiento';
  statusIcon: string;
}
