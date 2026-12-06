export type ThemeId =
  | 'aurora-cobalt'
  | 'crimson-rose'
  | 'obsidian-noir'
  | 'electric-violet'
  | 'abyssal-cyan'
  | 'sakura-mist'
  | 'emerald-forest'
  | 'steel-midnight';

export type ColorSchemePreference = 'system' | 'light' | 'dark';
export type ResolvedColorScheme = 'light' | 'dark';

export interface PaletteSwatch {
  hex: string;
  tailwindToken: string;
}

export interface LoginTheme {
  id: ThemeId;
  name: string;
  origin: 'Diseño propio' | 'Utilidades';
  sourceImage?: string;
  tagline: string;
  templateDescription: string;
  styleVariant: 'aurora' | 'glass' | 'editorial' | 'neon' | 'oceanic' | 'soft' | 'botanical' | 'industrial';
  swatches: PaletteSwatch[];
}

export const LOGIN_THEMES: readonly LoginTheme[] = [
  {
    id: 'aurora-cobalt',
    name: 'Aurora Cobalto',
    origin: 'Diseño propio',
    tagline: 'Índigo vibrante con destellos cian y ámbar',
    templateDescription: 'Sistema luminoso de alta legibilidad con superficies cristalinas e índigo cobalto.',
    styleVariant: 'aurora',
    swatches: [
      { hex: '#1e1b4b', tailwindToken: 'indigo-950' },
      { hex: '#4f46e5', tailwindToken: 'indigo-600' },
      { hex: '#818cf8', tailwindToken: 'indigo-400' },
      { hex: '#22d3ee', tailwindToken: 'cyan-400' },
      { hex: '#fbbf24', tailwindToken: 'amber-400' },
      { hex: '#eef2ff', tailwindToken: 'indigo-50' },
    ],
  },
  {
    id: 'crimson-rose',
    name: 'Carmesí Rosa',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.19 PM.jpeg',
    tagline: 'Equivalente Tailwind: rose-950 · pink-900 · rose-700 · pink-400',
    templateDescription: 'Estética cálida y expresiva en tonos borgoña, carmesí y rosa brillante.',
    styleVariant: 'glass',
    swatches: [
      { hex: '#4c0519', tailwindToken: 'rose-950' },
      { hex: '#831843', tailwindToken: 'pink-900' },
      { hex: '#be123c', tailwindToken: 'rose-700' },
      { hex: '#f43f5e', tailwindToken: 'rose-500' },
      { hex: '#f472b6', tailwindToken: 'pink-400' },
      { hex: '#fff1f2', tailwindToken: 'rose-50' },
    ],
  },
  {
    id: 'obsidian-noir',
    name: 'Obsidiana Mono',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.20 PM.jpeg',
    tagline: 'Equivalente Tailwind: neutral-950 · neutral-800 · neutral-500 · white',
    templateDescription: 'Diseño editorial monocromático con contraste arquitectónico puro y trazos definidos.',
    styleVariant: 'editorial',
    swatches: [
      { hex: '#0a0a0a', tailwindToken: 'neutral-950' },
      { hex: '#171717', tailwindToken: 'neutral-900' },
      { hex: '#262626', tailwindToken: 'neutral-800' },
      { hex: '#737373', tailwindToken: 'neutral-500' },
      { hex: '#d4d4d4', tailwindToken: 'neutral-300' },
      { hex: '#ffffff', tailwindToken: 'white' },
    ],
  },
  {
    id: 'electric-violet',
    name: 'Violeta Neón',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.20 PM(1).jpeg',
    tagline: 'Equivalente Tailwind: violet-950 · purple-900 · violet-700 · violet-300',
    templateDescription: 'Interfaz tecnológica de alto impacto con violetas eléctricos y acentos neón suaves.',
    styleVariant: 'neon',
    swatches: [
      { hex: '#2e1065', tailwindToken: 'violet-950' },
      { hex: '#4c1d95', tailwindToken: 'violet-900' },
      { hex: '#6d28d9', tailwindToken: 'violet-700' },
      { hex: '#a78bfa', tailwindToken: 'violet-400' },
      { hex: '#ddd6fe', tailwindToken: 'violet-200' },
      { hex: '#f5f3ff', tailwindToken: 'violet-50' },
    ],
  },
  {
    id: 'abyssal-cyan',
    name: 'Océano Abisal',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.20 PM(2).jpeg',
    tagline: 'Equivalente Tailwind: cyan-950 · teal-950 · cyan-800 · cyan-600 · sky-400',
    templateDescription: 'Composición oceánica profunda con tonos cian petróleo y reflejos azul cielo.',
    styleVariant: 'oceanic',
    swatches: [
      { hex: '#083344', tailwindToken: 'cyan-950' },
      { hex: '#042f2e', tailwindToken: 'teal-950' },
      { hex: '#155e75', tailwindToken: 'cyan-800' },
      { hex: '#0891b2', tailwindToken: 'cyan-600' },
      { hex: '#38bdf8', tailwindToken: 'sky-400' },
      { hex: '#334155', tailwindToken: 'slate-700' },
    ],
  },
  {
    id: 'sakura-mist',
    name: 'Bruma Sakura',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.20 PM(3).jpeg',
    tagline: 'Equivalente Tailwind: rose-200 · stone-300 · slate-50 · teal-100 · slate-600',
    templateDescription: 'Atmósfera suave en tonos pastel sakura y menta pálida con contraste equilibrado.',
    styleVariant: 'soft',
    swatches: [
      { hex: '#fecdd3', tailwindToken: 'rose-200' },
      { hex: '#d6d3d1', tailwindToken: 'stone-300' },
      { hex: '#f8fafc', tailwindToken: 'slate-50' },
      { hex: '#ccfbf1', tailwindToken: 'teal-100' },
      { hex: '#a5f3fc', tailwindToken: 'cyan-200' },
      { hex: '#475569', tailwindToken: 'slate-600' },
    ],
  },
  {
    id: 'emerald-forest',
    name: 'Bosque Esmeralda',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.20 PM(4).jpeg',
    tagline: 'Equivalente Tailwind: emerald-950 · teal-950 · emerald-800 · emerald-300',
    templateDescription: 'Paleta orgánica y serena inspirada en bosque esmeralda con acentos menta.',
    styleVariant: 'botanical',
    swatches: [
      { hex: '#022c22', tailwindToken: 'emerald-950' },
      { hex: '#042f2e', tailwindToken: 'teal-950' },
      { hex: '#064e3b', tailwindToken: 'emerald-900' },
      { hex: '#065f46', tailwindToken: 'emerald-800' },
      { hex: '#6ee7b7', tailwindToken: 'emerald-300' },
      { hex: '#ecfdf5', tailwindToken: 'emerald-50' },
    ],
  },
  {
    id: 'steel-midnight',
    name: 'Acero Nocturno',
    origin: 'Utilidades',
    sourceImage: 'WhatsApp Image 2026-11-25 at 4.35.21 PM.jpeg',
    tagline: 'Equivalente Tailwind: slate-950 · slate-900 · slate-800 · slate-600 · slate-200',
    templateDescription: 'Estética industrial de precisión en azul acero frío y pizarra metálica.',
    styleVariant: 'industrial',
    swatches: [
      { hex: '#020617', tailwindToken: 'slate-950' },
      { hex: '#0f172a', tailwindToken: 'slate-900' },
      { hex: '#1e293b', tailwindToken: 'slate-800' },
      { hex: '#475569', tailwindToken: 'slate-600' },
      { hex: '#94a3b8', tailwindToken: 'slate-400' },
      { hex: '#e2e8f0', tailwindToken: 'slate-200' },
    ],
  },
];
