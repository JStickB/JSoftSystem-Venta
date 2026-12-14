import { Component, computed, effect, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MasterEntityStatus } from '../../models/sales-schema.model';

export interface CrudColumnDef {
  key: string;
  label: string;
  subKey?: string;
  badge?: boolean;
  align?: 'start' | 'end';
}

export interface CrudFilterDef {
  key: string;
  label: string;
  allLabel: string;
}

export interface CrudFieldDef {
  key: string;
  label: string;
  type: 'text' | 'email' | 'number' | 'date' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: readonly { value: string; label: string }[];
  defaultValue?: string | number;
  section?: string;
  colSpan?: 1 | 2;
  visibleWhen?: { key: string; values: readonly string[] };
}

export interface CrudAuditInfo {
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface CrudRowItem {
  id: string;
  primary: string;
  primarySub?: string;
  estado: MasterEntityStatus;
  values: Record<string, string | number | undefined>;
  audit?: CrudAuditInfo;
}

interface FieldSectionGroup {
  name: string;
  fields: CrudFieldDef[];
}

@Component({
  selector: 'app-master-crud',
  imports: [FormsModule],
  template: `
    <div class="erp-view-enter space-y-4">
      <div class="visually-hidden" aria-live="polite" aria-atomic="true">
        {{ liveStatus() }}
      </div>

      @if (viewMode() === 'form' && useFullPageForm()) {
        <div class="erp-view-enter space-y-4">
          <section class="theme-card bg-surface border border-border shadow-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="space-y-1 min-w-0">
              <button
                type="button"
                (click)="cancelFullPageForm()"
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                <span>Volver a {{ title() }}</span>
              </button>
              <h2 class="text-lg sm:text-xl font-bold tracking-tight text-ink truncate">
                {{ editingId() ? 'Editar registro' : createButtonLabel() }}
              </h2>
              <p class="text-[13px] text-ink-muted">
                Completa los campos requeridos (*). Los cambios se reflejan inmediatamente en el listado.
              </p>
            </div>

            <button
              type="button"
              (click)="cancelFullPageForm()"
              class="touch-target h-11 w-full sm:w-auto shrink-0 rounded-xl border border-border-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancelar y volver
            </button>
          </section>

          <form (submit)="submitForm($event)" class="space-y-4">
            @for (group of formSections(); track group.name) {
              <section class="theme-card bg-surface border border-border shadow-md p-5 sm:p-6 space-y-4">
                <div class="pb-3 border-b border-border flex items-center justify-between gap-2">
                  <h3 class="text-base font-bold tracking-tight text-ink">{{ group.name }}</h3>
                  <span class="text-xs font-semibold text-ink-muted">
                    {{ group.fields.length }} campos
                  </span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  @for (field of group.fields; track field.key) {
                    <div
                      class="flex flex-col gap-1.5"
                      [class.md:col-span-2]="field.colSpan === 2"
                    >
                      <label [for]="idPrefix() + '-page-fld-' + field.key" class="text-xs font-semibold text-ink">
                        {{ field.label }}
                        @if (field.required) {
                          <span class="text-error" aria-hidden="true">*</span>
                        }
                      </label>

                      @if (field.type === 'select') {
                        <select
                          [id]="idPrefix() + '-page-fld-' + field.key"
                          [name]="field.key"
                          [required]="!!field.required"
                          [ngModel]="formModel()[field.key] ?? ''"
                          (ngModelChange)="updateFormField(field.key, $event)"
                          class="brand-select h-11 w-full text-sm px-3"
                        >
                          @for (opt of field.options ?? []; track opt.value) {
                            <option [value]="opt.value">{{ opt.label }}</option>
                          }
                        </select>
                      } @else {
                        <input
                          [id]="idPrefix() + '-page-fld-' + field.key"
                          [name]="field.key"
                          [type]="field.type"
                          [required]="!!field.required"
                          [placeholder]="field.placeholder ?? ''"
                          [ngModel]="formModel()[field.key] ?? ''"
                          (ngModelChange)="updateFormField(field.key, $event)"
                          class="login-input h-11 w-full rounded-xl border border-border-strong bg-surface-muted px-3.5 text-sm text-ink"
                        />
                      }
                    </div>
                  }
                </div>
              </section>
            }

            <section class="theme-card bg-surface border border-border shadow-md p-4 sm:p-5 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
              <button
                type="button"
                (click)="cancelFullPageForm()"
                class="touch-target h-11 w-full sm:w-auto rounded-xl border border-border-strong px-5 text-sm font-semibold text-ink hover:bg-surface-muted transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                class="touch-target h-11 w-full sm:w-auto rounded-xl bg-brand text-brand-ink px-6 text-sm font-semibold hover:bg-brand-hover transition-colors shadow-sm cursor-pointer"
              >
                {{ editingId() ? 'Guardar cambios' : 'Registrar' }}
              </button>
            </section>
          </form>

          <footer
            aria-label="Bloque de seguridad y auditoría operativa"
            class="theme-panel-card rounded-2xl px-5 py-4 text-white shadow-lg space-y-3"
          >
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 shrink-0 rounded-full bg-cyan-300 ring-4 ring-cyan-300/20" aria-hidden="true"></span>
              <p class="text-xs font-bold tracking-[0.12em] uppercase text-cyan-200">
                Bloque de seguridad y auditoría operativa
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold tracking-wider uppercase text-white/70">
                  Metadatos de creación (registrado por):
                </p>
                <div class="rounded-xl bg-black/25 border border-white/15 px-3.5 py-2.5 flex flex-wrap items-center gap-3 text-xs">
                  <span class="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400/15 border border-cyan-300/30 text-cyan-200 px-2.5 py-1 font-bold tabular-nums">
                    <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                    <span>{{ activeAudit().createdBy }}</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5 text-white/85 tabular-nums">
                    <svg class="h-3.5 w-3.5 shrink-0 text-white/65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{{ activeAudit().createdAt }}</span>
                  </span>
                </div>
              </div>

              <div class="space-y-1.5">
                <p class="text-[11px] font-semibold tracking-wider uppercase text-white/70">
                  Historial de última modificación:
                </p>
                <div class="rounded-xl bg-black/25 border border-white/15 px-3.5 py-2.5 flex flex-wrap items-center gap-3 text-xs">
                  <span class="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 border border-amber-300/30 text-amber-200 px-2.5 py-1 font-bold tabular-nums">
                    <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                    </svg>
                    <span>{{ activeAudit().updatedBy || 'Sin cambios' }}</span>
                  </span>
                  <span class="inline-flex items-center gap-1.5 text-white/85 tabular-nums">
                    <svg class="h-3.5 w-3.5 shrink-0 text-white/65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>{{ activeAudit().updatedAt || 'Pendiente de registro' }}</span>
                  </span>
                </div>
              </div>
            </div>
          </footer>
        </div>
      } @else {
        <section class="theme-card bg-surface border border-border shadow-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex items-center gap-3.5 min-w-0">
            <div
              class="h-11 w-11 shrink-0 rounded-xl bg-accent-soft text-brand flex items-center justify-center shadow-2xs"
              aria-hidden="true"
            >
              <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <line x1="7" y1="9" x2="17" y2="9" />
                <line x1="7" y1="13" x2="13" y2="13" />
                <line x1="7" y1="17" x2="11" y2="17" />
              </svg>
            </div>
            <div class="min-w-0">
              <h2 class="text-lg sm:text-xl font-bold tracking-tight text-ink truncate">
                {{ title() }}
              </h2>
              <p class="text-[13px] text-ink-muted">
                {{ subtitle() }}
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="openCreate()"
            class="touch-target h-11 w-full sm:w-auto shrink-0 rounded-xl bg-brand text-brand-ink px-4 text-sm font-semibold hover:bg-brand-hover transition-colors whitespace-nowrap flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span aria-hidden="true">+</span>
            <span>{{ createButtonLabel() }}</span>
          </button>
        </section>

        <section
          aria-label="Filtros de búsqueda"
          class="theme-card bg-surface border border-border shadow-sm p-4"
        >
          <div
            class="grid grid-cols-1 sm:grid-cols-2 gap-3"
            [class]="extraFilters().length >= 2 ? 'xl:grid-cols-4' : extraFilters().length === 1 ? 'xl:grid-cols-3' : 'xl:grid-cols-2'"
          >
            <div class="flex flex-col gap-1">
              <label [for]="idPrefix() + '-search'" class="text-xs font-semibold text-ink-muted">
                {{ searchLabel() }}
              </label>
              <div class="relative flex items-center">
                <svg
                  class="h-4 w-4 text-ink-muted absolute start-3 pointer-events-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  [id]="idPrefix() + '-search'"
                  type="search"
                  [ngModel]="searchQuery()"
                  (ngModelChange)="onSearchChange($event)"
                  [placeholder]="searchPlaceholder()"
                  class="login-input h-11 w-full rounded-xl border border-border-strong bg-surface-muted ps-9 pe-3 text-sm text-ink"
                />
              </div>
            </div>

            <div class="flex flex-col gap-1">
              <label [for]="idPrefix() + '-status'" class="text-xs font-semibold text-ink-muted">
                Estado
              </label>
              <select
                [id]="idPrefix() + '-status'"
                [ngModel]="statusFilter()"
                (ngModelChange)="onStatusFilterChange($event)"
                class="brand-select h-11 w-full text-sm py-1.5 px-3"
              >
                <option value="ALL">Todos los estados</option>
                <option value="ACT">Activo</option>
                <option value="INA">Inactivo</option>
              </select>
            </div>

            @for (flt of extraFilters(); track flt.key) {
              <div class="flex flex-col gap-1">
                <label [for]="idPrefix() + '-flt-' + flt.key" class="text-xs font-semibold text-ink-muted">
                  {{ flt.label }}
                </label>
                <select
                  [id]="idPrefix() + '-flt-' + flt.key"
                  [ngModel]="extraFilterValues()[flt.key] ?? 'ALL'"
                  (ngModelChange)="onExtraFilterChange(flt.key, $event)"
                  class="brand-select h-11 w-full text-sm py-1.5 px-3"
                >
                  <option value="ALL">{{ flt.allLabel }}</option>
                  @for (opt of filterOptionsMap()[flt.key] ?? []; track opt) {
                    <option [value]="opt">{{ opt }}</option>
                  }
                </select>
              </div>
            }
          </div>
        </section>

        <section class="theme-card bg-surface border border-border shadow-lg overflow-hidden">
          <div class="hidden md:block overflow-x-auto">
            <table class="w-full text-sm border-collapse">
              <thead class="bg-surface-muted/80 border-b border-border text-ink-muted text-xs">
                <tr>
                  <th class="px-5 py-3.5 text-start font-semibold">{{ primaryColumnLabel() }}</th>
                  @for (col of columns(); track col.key) {
                    <th
                      class="px-4 py-3.5 font-semibold"
                      [class]="col.align === 'end' ? 'text-end' : 'text-start'"
                    >
                      {{ col.label }}
                    </th>
                  }
                  <th class="px-4 py-3.5 text-center font-semibold">Estado</th>
                  <th class="px-5 py-3.5 text-end font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border">
                @if (pagedItems().length === 0) {
                  <tr>
                    <td [attr.colspan]="columns().length + 3" class="px-6 py-10 text-center text-sm text-ink-muted">
                      No se encontraron registros con los filtros actuales.
                    </td>
                  </tr>
                } @else {
                  @for (item of pagedItems(); track item.id) {
                    <tr class="hover:bg-surface-muted/50 transition-colors">
                      <td class="px-5 py-3.5">
                        <div class="flex items-center gap-3 min-w-0">
                          <div
                            class="h-9 w-9 shrink-0 rounded-full bg-accent-soft text-brand font-bold text-xs flex items-center justify-center"
                            aria-hidden="true"
                          >
                            {{ getInitials(item.primary) }}
                          </div>
                          <div class="min-w-0">
                            <p class="font-semibold text-ink truncate max-w-64">{{ item.primary }}</p>
                            @if (item.primarySub) {
                              <p class="text-xs text-ink-muted tabular-nums truncate">{{ item.primarySub }}</p>
                            }
                          </div>
                        </div>
                      </td>

                      @for (col of columns(); track col.key) {
                        <td
                          class="px-4 py-3.5"
                          [class]="col.align === 'end' ? 'text-end tabular-nums whitespace-nowrap' : 'text-start'"
                        >
                          @if (col.badge) {
                            <span class="inline-flex items-center rounded-full bg-accent-soft text-accent px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
                              {{ item.values[col.key] ?? '—' }}
                            </span>
                          } @else {
                            <p class="text-ink font-medium">{{ item.values[col.key] ?? '—' }}</p>
                          }
                          @if (col.subKey && item.values[col.subKey]) {
                            <p class="text-xs text-ink-muted tabular-nums">{{ item.values[col.subKey] }}</p>
                          }
                        </td>
                      }

                      <td class="px-4 py-3.5 text-center whitespace-nowrap">
                        @if (item.estado === 'ACT') {
                          <span class="inline-flex items-center gap-1.5 rounded-full bg-success-bg text-success px-2.5 py-0.5 text-xs font-semibold">
                            <span class="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true"></span>
                            Activo
                          </span>
                        } @else {
                          <span class="inline-flex items-center gap-1.5 rounded-full bg-surface-muted border border-border text-ink-muted px-2.5 py-0.5 text-xs font-semibold">
                            <span class="h-1.5 w-1.5 rounded-full bg-ink-muted" aria-hidden="true"></span>
                            Inactivo
                          </span>
                        }
                      </td>

                      <td class="px-5 py-3.5 text-end whitespace-nowrap">
                        <div class="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            (click)="openViewDialog(item)"
                            [attr.aria-label]="'Ver detalle de ' + item.primary"
                            title="Ver detalle"
                            class="h-9 w-9 rounded-lg border border-border bg-surface text-ink-muted hover:text-brand hover:border-brand hover:bg-accent-soft transition-colors flex items-center justify-center cursor-pointer"
                          >
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            (click)="openEdit(item)"
                            [attr.aria-label]="'Editar ' + item.primary"
                            title="Editar"
                            class="h-9 w-9 rounded-lg border border-border bg-surface text-ink-muted hover:text-brand hover:border-brand hover:bg-accent-soft transition-colors flex items-center justify-center cursor-pointer"
                          >
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            type="button"
                            (click)="onToggleStatus(item)"
                            [attr.aria-label]="(item.estado === 'ACT' ? 'Desactivar ' : 'Activar ') + item.primary"
                            [title]="item.estado === 'ACT' ? 'Desactivar registro' : 'Activar registro'"
                            class="h-9 w-9 rounded-lg border border-border bg-surface text-ink-muted hover:text-accent hover:border-accent hover:bg-accent-soft transition-colors flex items-center justify-center cursor-pointer"
                          >
                            @if (item.estado === 'ACT') {
                              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                              </svg>
                            } @else {
                              <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                              </svg>
                            }
                          </button>
                          <button
                            type="button"
                            (click)="openDeleteDialog(item)"
                            [attr.aria-label]="'Eliminar ' + item.primary"
                            title="Eliminar"
                            class="h-9 w-9 rounded-lg border border-border bg-surface text-ink-muted hover:text-error hover:border-error hover:bg-error-bg transition-colors flex items-center justify-center cursor-pointer"
                          >
                            <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <div class="md:hidden divide-y divide-border">
            @if (pagedItems().length === 0) {
              <p class="px-5 py-8 text-center text-sm text-ink-muted">
                No se encontraron registros con los filtros actuales.
              </p>
            } @else {
              @for (item of pagedItems(); track item.id) {
                <article class="p-4 space-y-3">
                  <div class="flex items-start justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div
                        class="h-9 w-9 shrink-0 rounded-full bg-accent-soft text-brand font-bold text-xs flex items-center justify-center"
                        aria-hidden="true"
                      >
                        {{ getInitials(item.primary) }}
                      </div>
                      <div class="min-w-0">
                        <p class="font-semibold text-sm text-ink leading-snug">{{ item.primary }}</p>
                        @if (item.primarySub) {
                          <p class="text-xs text-ink-muted tabular-nums">{{ item.primarySub }}</p>
                        }
                      </div>
                    </div>
                    @if (item.estado === 'ACT') {
                      <span class="shrink-0 inline-flex items-center gap-1 rounded-full bg-success-bg text-success px-2.5 py-0.5 text-xs font-semibold">
                        Activo
                      </span>
                    } @else {
                      <span class="shrink-0 inline-flex items-center gap-1 rounded-full bg-surface-muted border border-border text-ink-muted px-2.5 py-0.5 text-xs font-semibold">
                        Inactivo
                      </span>
                    }
                  </div>

                  <dl class="space-y-1.5 text-[13px]">
                    @for (col of columns(); track col.key) {
                      <div class="flex items-start justify-between gap-3">
                        <dt class="text-ink-muted font-medium shrink-0">{{ col.label }}:</dt>
                        <dd class="text-end text-ink font-medium min-w-0">
                          <span class="block">{{ item.values[col.key] ?? '—' }}</span>
                          @if (col.subKey && item.values[col.subKey]) {
                            <span class="block text-xs text-ink-muted">{{ item.values[col.subKey] }}</span>
                          }
                        </dd>
                      </div>
                    }
                  </dl>

                  <div class="pt-2 border-t border-border flex items-center justify-end gap-2">
                    <button
                      type="button"
                      (click)="openViewDialog(item)"
                      class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted cursor-pointer"
                    >
                      Ver
                    </button>
                    <button
                      type="button"
                      (click)="openEdit(item)"
                      class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-brand hover:bg-accent-soft cursor-pointer"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      (click)="onToggleStatus(item)"
                      class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {{ item.estado === 'ACT' ? 'Inactivar' : 'Activar' }}
                    </button>
                    <button
                      type="button"
                      (click)="openDeleteDialog(item)"
                      class="rounded-lg border border-error/40 bg-error-bg/40 px-3 py-1.5 text-xs font-semibold text-error hover:bg-error hover:text-white cursor-pointer"
                    >
                      Eliminar
                    </button>
                  </div>
                </article>
              }
            }
          </div>

          <div class="px-5 py-3.5 border-t border-border bg-surface-muted/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]">
            <p class="text-ink-muted tabular-nums">
              Página <strong class="text-ink">{{ currentPage() }}</strong> de
              <strong class="text-ink">{{ totalPages() }}</strong>
              (Mostrando {{ pagedItems().length }} de {{ filteredItems().length }} filtrados)
            </p>

            <nav aria-label="Paginación de registros" class="inline-flex items-center gap-1.5">
              <button
                type="button"
                [disabled]="currentPage() <= 1"
                (click)="goToPage(currentPage() - 1)"
                class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Anterior
              </button>
              @for (page of pageNumbers(); track page) {
                <button
                  type="button"
                  (click)="goToPage(page)"
                  [attr.aria-current]="currentPage() === page ? 'page' : null"
                  class="h-8 w-8 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer"
                  [class]="
                    currentPage() === page
                      ? 'bg-brand text-brand-ink shadow-xs'
                      : 'border border-border bg-surface text-ink-muted hover:text-ink hover:bg-surface-muted'
                  "
                >
                  {{ page }}
                </button>
              }
              <button
                type="button"
                [disabled]="currentPage() >= totalPages()"
                (click)="goToPage(currentPage() + 1)"
                class="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
              >
                Siguiente
              </button>
            </nav>
          </div>
        </section>

        <footer
          aria-label="Resumen operativo del módulo"
          class="theme-panel-card rounded-2xl px-5 py-4 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-300 ring-4 ring-emerald-300/20" aria-hidden="true"></span>
            <div class="min-w-0">
              <p class="text-sm font-bold tracking-wide uppercase truncate">
                {{ moduleFooterTitle() }}
              </p>
              <p class="text-xs text-white/80">
                Consistencia de datos en tiempo real y control de registros activos.
              </p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <div class="rounded-xl bg-black/25 border border-white/15 px-3.5 py-2 text-xs">
              <span class="text-white/70 block text-[11px]">Módulo de datos</span>
              <strong class="font-semibold text-white">{{ dataSourceLabel() }}</strong>
            </div>
            <div class="rounded-xl bg-black/25 border border-white/15 px-3.5 py-2 text-xs tabular-nums">
              <span class="text-white/70 block text-[11px]">Total registros</span>
              <strong class="font-semibold text-white">
                {{ items().length }} {{ entityPlural() }} · {{ activeCount() }} activos
              </strong>
            </div>
            <div class="rounded-xl bg-black/25 border border-white/15 px-3.5 py-2 text-xs">
              <span class="text-white/70 block text-[11px]">Sincronización</span>
              <strong class="font-semibold text-emerald-300">● En línea · Vigente</strong>
            </div>
          </div>
        </footer>
      }

      <dialog
        #viewDialog
        aria-labelledby="crud-view-title"
        (click)="onBackdropClick($event, 'view')"
        class="m-auto w-[min(92vw,32rem)] max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-xs"
      >
        @if (selectedItem(); as rec) {
          <div class="theme-panel-card px-5 py-4 text-white flex items-center justify-between gap-3">
            <div class="min-w-0">
              <p class="text-xs text-white/80">Detalle del registro</p>
              <h3 id="crud-view-title" class="text-lg font-bold truncate">{{ rec.primary }}</h3>
            </div>
            <button
              type="button"
              (click)="closeDialog('view')"
              aria-label="Cerrar detalle"
              class="h-9 w-9 shrink-0 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          </div>
          <div class="p-5 space-y-4">
            <dl class="rounded-xl border border-border bg-surface-muted p-4 space-y-2.5 text-sm">
              @if (rec.primarySub) {
                <div class="flex items-center justify-between gap-2">
                  <dt class="text-ink-muted">Código</dt>
                  <dd class="font-semibold tabular-nums text-ink">{{ rec.primarySub }}</dd>
                </div>
              }
              @for (field of visibleFieldsForRecord(rec); track field.key) {
                <div class="flex items-center justify-between gap-3">
                  <dt class="text-ink-muted">{{ field.label }}</dt>
                  <dd class="font-semibold text-ink text-end">{{ rec.values[field.key] || '—' }}</dd>
                </div>
              }
              <div class="flex items-center justify-between gap-2 pt-2 border-t border-border">
                <dt class="text-ink-muted">Estado</dt>
                <dd class="font-bold" [class]="rec.estado === 'ACT' ? 'text-success' : 'text-ink-muted'">
                  {{ rec.estado === 'ACT' ? 'Activo' : 'Inactivo' }}
                </dd>
              </div>
            </dl>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                (click)="closeDialog('view')"
                class="rounded-xl border border-border-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                (click)="switchToEditFromView(rec)"
                class="rounded-xl bg-brand text-brand-ink px-4 py-2 text-sm font-semibold hover:bg-brand-hover cursor-pointer"
              >
                Editar registro
              </button>
            </div>
          </div>
        }
      </dialog>

      <dialog
        #formDialog
        aria-labelledby="crud-form-title"
        (click)="onBackdropClick($event, 'form')"
        class="m-auto w-[min(94vw,34rem)] max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-xs"
      >
        <div class="theme-panel-card px-5 py-4 text-white flex items-center justify-between gap-3">
          <div>
            <p class="text-xs text-white/80">{{ title() }}</p>
            <h3 id="crud-form-title" class="text-lg font-bold">
              {{ editingId() ? 'Editar registro' : createButtonLabel() }}
            </h3>
          </div>
          <button
            type="button"
            (click)="closeDialog('form')"
            aria-label="Cerrar formulario"
            class="h-9 w-9 shrink-0 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form (submit)="submitForm($event)" class="p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            @for (field of visibleFormFields(); track field.key) {
              <div class="flex flex-col gap-1" [class.sm:col-span-2]="field.type === 'email' || field.colSpan === 2">
                <label [for]="idPrefix() + '-fld-' + field.key" class="text-xs font-semibold text-ink">
                  {{ field.label }}
                  @if (field.required) {
                    <span class="text-error" aria-hidden="true">*</span>
                  }
                </label>

                @if (field.type === 'select') {
                  <select
                    [id]="idPrefix() + '-fld-' + field.key"
                    [name]="field.key"
                    [required]="!!field.required"
                    [ngModel]="formModel()[field.key] ?? ''"
                    (ngModelChange)="updateFormField(field.key, $event)"
                    class="brand-select h-11 w-full text-sm px-3"
                  >
                    @for (opt of field.options ?? []; track opt.value) {
                      <option [value]="opt.value">{{ opt.label }}</option>
                    }
                  </select>
                } @else {
                  <input
                    [id]="idPrefix() + '-fld-' + field.key"
                    [name]="field.key"
                    [type]="field.type"
                    [required]="!!field.required"
                    [placeholder]="field.placeholder ?? ''"
                    [ngModel]="formModel()[field.key] ?? ''"
                    (ngModelChange)="updateFormField(field.key, $event)"
                    class="login-input h-11 w-full rounded-xl border border-border-strong bg-surface-muted px-3.5 text-sm text-ink"
                  />
                }
              </div>
            }
          </div>

          <div class="theme-panel-card rounded-xl px-4 py-3 text-white space-y-2.5">
            <div class="flex items-center gap-2">
              <span class="h-2 w-2 shrink-0 rounded-full bg-cyan-300" aria-hidden="true"></span>
              <p class="text-[11px] font-bold tracking-wider uppercase text-cyan-200">
                Auditoría operativa
              </p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div class="rounded-lg bg-black/25 border border-white/15 px-3 py-2 space-y-0.5">
                <span class="block text-[10px] uppercase text-white/65">Creado por</span>
                <p class="font-semibold tabular-nums text-cyan-200">{{ activeAudit().createdBy }} · <span class="text-white/85 font-normal">{{ activeAudit().createdAt }}</span></p>
              </div>
              <div class="rounded-lg bg-black/25 border border-white/15 px-3 py-2 space-y-0.5">
                <span class="block text-[10px] uppercase text-white/65">Última modificación</span>
                <p class="font-semibold tabular-nums text-amber-200">{{ activeAudit().updatedBy || 'Sin cambios' }} · <span class="text-white/85 font-normal">{{ activeAudit().updatedAt || '—' }}</span></p>
              </div>
            </div>
          </div>

          <div class="pt-3 border-t border-border flex justify-end gap-2">
            <button
              type="button"
              (click)="closeDialog('form')"
              class="touch-target rounded-xl border border-border-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="touch-target rounded-xl bg-brand text-brand-ink px-5 py-2 text-sm font-semibold hover:bg-brand-hover cursor-pointer"
            >
              {{ editingId() ? 'Guardar cambios' : 'Crear registro' }}
            </button>
          </div>
        </form>
      </dialog>

      <dialog
        #deleteDialog
        aria-labelledby="crud-delete-title"
        (click)="onBackdropClick($event, 'delete')"
        class="m-auto w-[min(92vw,26rem)] rounded-2xl border border-border bg-surface p-6 text-ink shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-xs"
      >
        @if (selectedItem(); as rec) {
          <h3 id="crud-delete-title" class="text-lg font-bold text-ink">Confirmar eliminación</h3>
          <p class="mt-2 text-sm text-ink-muted">
            ¿Seguro que deseas eliminar <strong class="text-ink">{{ rec.primary }}</strong>? Esta acción quitará el registro del listado actual.
          </p>
          <div class="mt-5 flex justify-end gap-2">
            <button
              type="button"
              (click)="closeDialog('delete')"
              class="touch-target rounded-xl border border-border-strong px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              (click)="confirmDelete(rec)"
              class="touch-target rounded-xl bg-error text-white px-4 py-2 text-sm font-semibold hover:opacity-90 cursor-pointer"
            >
              Sí, eliminar
            </button>
          </div>
        }
      </dialog>
    </div>
  `,
})
export class MasterCrudComponent {
  readonly idPrefix = input.required<string>();
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
  readonly createButtonLabel = input.required<string>();
  readonly searchLabel = input('Buscar registro');
  readonly searchPlaceholder = input('Buscar por nombre o código…');
  readonly primaryColumnLabel = input('Registro');
  readonly moduleFooterTitle = input.required<string>();
  readonly dataSourceLabel = input.required<string>();
  readonly entityPlural = input.required<string>();

  readonly items = input.required<readonly CrudRowItem[]>();
  readonly columns = input.required<readonly CrudColumnDef[]>();
  readonly extraFilters = input<readonly CrudFilterDef[]>([]);
  readonly fields = input.required<readonly CrudFieldDef[]>();
  readonly pageSize = input(5);

  readonly saved = output<{ id?: string; values: Record<string, string> }>();
  readonly statusToggled = output<string>();
  readonly deleted = output<string>();

  private readonly viewDialogRef = viewChild<ElementRef<HTMLDialogElement>>('viewDialog');
  private readonly formDialogRef = viewChild<ElementRef<HTMLDialogElement>>('formDialog');
  private readonly deleteDialogRef = viewChild<ElementRef<HTMLDialogElement>>('deleteDialog');

  protected readonly viewMode = signal<'list' | 'form'>('list');
  protected readonly searchQuery = signal('');
  protected readonly statusFilter = signal<'ALL' | MasterEntityStatus>('ALL');
  protected readonly extraFilterValues = signal<Record<string, string>>({});
  protected readonly currentPage = signal(1);
  protected readonly selectedItem = signal<CrudRowItem | null>(null);
  protected readonly editingId = signal<string | null>(null);
  protected readonly formModel = signal<Record<string, string>>({});
  protected readonly activeAudit = signal<CrudAuditInfo>({
    createdBy: 'ADMIN01',
    createdAt: 'Pendiente al guardar',
    updatedBy: 'Sin cambios',
    updatedAt: '—',
  });
  protected readonly liveStatus = signal('');

  // Si el mantenimiento tiene más de 5 campos lo abro en página completa, si no en modal
  protected readonly useFullPageForm = computed(() => this.fields().length > 5);

  // Filtro los campos condicionales según el valor actual del formulario
  protected readonly visibleFormFields = computed(() => {
    const model = this.formModel();
    return this.fields().filter((f) => {
      if (!f.visibleWhen) return true;
      return f.visibleWhen.values.includes(model[f.visibleWhen.key] ?? '');
    });
  });

  // Aquí armo las secciones del formulario según lo que esté visible
  protected readonly formSections = computed<FieldSectionGroup[]>(() => {
    const groups = new Map<string, CrudFieldDef[]>();
    for (const field of this.visibleFormFields()) {
      const sectionName = field.section ?? 'Datos generales';
      const existing = groups.get(sectionName);
      if (existing) {
        existing.push(field);
      } else {
        groups.set(sectionName, [field]);
      }
    }
    return Array.from(groups.entries()).map(([name, fields]) => ({ name, fields }));
  });

  protected readonly activeCount = computed(
    () => this.items().filter((item) => item.estado === 'ACT').length,
  );

  protected readonly filterOptionsMap = computed<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const flt of this.extraFilters()) {
      const unique = new Set<string>();
      for (const item of this.items()) {
        const val = String(item.values[flt.key] ?? '').trim();
        if (val) unique.add(val);
      }
      map[flt.key] = Array.from(unique).sort((a, b) => a.localeCompare(b, 'es'));
    }
    return map;
  });

  protected readonly filteredItems = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    const status = this.statusFilter();
    const extras = this.extraFilterValues();

    return this.items().filter((item) => {
      if (status !== 'ALL' && item.estado !== status) return false;

      for (const flt of this.extraFilters()) {
        const chosen = extras[flt.key] ?? 'ALL';
        if (chosen !== 'ALL' && String(item.values[flt.key] ?? '') !== chosen) {
          return false;
        }
      }

      if (!q) return true;
      const haystack = [
        item.primary,
        item.primarySub ?? '',
        ...Object.values(item.values).map((v) => String(v ?? '')),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / this.pageSize())),
  );

  protected readonly pageNumbers = computed(() =>
    Array.from({ length: this.totalPages() }, (_, idx) => idx + 1),
  );

  protected readonly pagedItems = computed(() => {
    const size = this.pageSize();
    const page = Math.min(this.currentPage(), this.totalPages());
    const start = (page - 1) * size;
    return this.filteredItems().slice(start, start + size);
  });

  // Si el filtro reduce las páginas o cambio de mantenimiento, ajusto la vista para no quedar en una página vacía
  constructor() {
    effect(() => {
      const maxPage = this.totalPages();
      if (this.currentPage() > maxPage) {
        this.currentPage.set(maxPage);
      }
    });
    effect(() => {
      this.idPrefix();
      this.viewMode.set('list');
    });
  }

  protected visibleFieldsForRecord(rec: CrudRowItem): CrudFieldDef[] {
    return this.fields().filter((f) => {
      if (!f.visibleWhen) return true;
      const val = String(rec.values[f.visibleWhen.key] ?? '');
      return f.visibleWhen.values.includes(val);
    });
  }

  protected getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  protected onSearchChange(val: string): void {
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  protected onStatusFilterChange(val: 'ALL' | MasterEntityStatus): void {
    this.statusFilter.set(val);
    this.currentPage.set(1);
  }

  protected onExtraFilterChange(key: string, val: string): void {
    this.extraFilterValues.update((prev) => ({ ...prev, [key]: val }));
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    const bounded = Math.max(1, Math.min(page, this.totalPages()));
    this.currentPage.set(bounded);
  }

  protected openViewDialog(item: CrudRowItem): void {
    this.selectedItem.set(item);
    this.showModal(this.viewDialogRef()?.nativeElement);
  }

  // Preparo el formulario con valores por defecto y lo abro en modal o página completa
  protected openCreate(): void {
    this.editingId.set(null);
    const initial: Record<string, string> = {};
    for (const f of this.fields()) {
      initial[f.key] = String(f.defaultValue ?? (f.options?.[0]?.value ?? ''));
    }
    this.formModel.set(initial);
    this.activeAudit.set({
      createdBy: 'ADMIN01',
      createdAt: this.formatNowTimestamp(),
      updatedBy: 'Sin modificaciones',
      updatedAt: 'Nuevo registro',
    });
    if (this.useFullPageForm()) {
      this.viewMode.set('form');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.showModal(this.formDialogRef()?.nativeElement);
    }
  }

  // Cargo los datos y la auditoría del registro seleccionado para editarlo
  protected openEdit(item: CrudRowItem): void {
    this.editingId.set(item.id);
    const initial: Record<string, string> = {};
    for (const f of this.fields()) {
      initial[f.key] = String(item.values[f.key] ?? f.defaultValue ?? '');
    }
    this.formModel.set(initial);
    this.activeAudit.set(
      item.audit ?? {
        createdBy: 'ADMIN01',
        createdAt: '2026-11-15 09:30:15',
        updatedBy: 'ADMIN01',
        updatedAt: '2026-12-06 14:10:00',
      },
    );
    if (this.useFullPageForm()) {
      this.viewMode.set('form');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      this.showModal(this.formDialogRef()?.nativeElement);
    }
  }

  private formatNowTimestamp(): string {
    const now = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}`;
  }

  protected cancelFullPageForm(): void {
    this.viewMode.set('list');
    this.editingId.set(null);
  }

  protected switchToEditFromView(item: CrudRowItem): void {
    this.closeDialog('view');
    this.openEdit(item);
  }

  protected openDeleteDialog(item: CrudRowItem): void {
    this.selectedItem.set(item);
    this.showModal(this.deleteDialogRef()?.nativeElement);
  }

  protected updateFormField(key: string, value: string): void {
    this.formModel.update((prev) => ({ ...prev, [key]: value }));
  }

  // Valido con HTML5 antes de emitir los datos guardados al componente padre
  protected submitForm(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const id = this.editingId() ?? undefined;
    this.saved.emit({ id, values: { ...this.formModel() } });
    this.liveStatus.set(id ? 'Registro actualizado correctamente.' : 'Nuevo registro creado correctamente.');
    if (this.useFullPageForm()) {
      this.viewMode.set('list');
    } else {
      this.closeDialog('form');
    }
  }

  protected onToggleStatus(item: CrudRowItem): void {
    this.statusToggled.emit(item.id);
    this.liveStatus.set(
      `Estado de ${item.primary} cambiado a ${item.estado === 'ACT' ? 'Inactivo' : 'Activo'}.`,
    );
  }

  protected confirmDelete(item: CrudRowItem): void {
    this.deleted.emit(item.id);
    this.liveStatus.set(`Registro ${item.primary} eliminado.`);
    this.closeDialog('delete');
  }

  protected closeDialog(kind: 'view' | 'form' | 'delete'): void {
    const el =
      kind === 'view'
        ? this.viewDialogRef()?.nativeElement
        : kind === 'form'
          ? this.formDialogRef()?.nativeElement
          : this.deleteDialogRef()?.nativeElement;
    if (el?.open) el.close();
  }

  // Cierro el modal si hacen clic directo sobre el fondo del dialog
  protected onBackdropClick(event: MouseEvent, kind: 'view' | 'form' | 'delete'): void {
    const el =
      kind === 'view'
        ? this.viewDialogRef()?.nativeElement
        : kind === 'form'
          ? this.formDialogRef()?.nativeElement
          : this.deleteDialogRef()?.nativeElement;
    if (el && event.target === el) {
      this.closeDialog(kind);
    }
  }

  private showModal(dialog?: HTMLDialogElement): void {
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }
}
