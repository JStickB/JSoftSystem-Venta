# JSoft System — Angular + Tailwind Multi-Theme Login & UI Templates

Proyecto de portafolio construido con **Angular 22** y **Tailwind CSS v4** bajo una arquitectura modular **`core / shared / features`**.

🌐 **Demo en vivo (GitHub Pages):** https://jstickb.github.io/jsoft-login/

## Características principales

- **Pantalla de inicio de sesión accesible y responsive:** validaciones tras interacción (`:user-invalid` + sincronización ARIA), soporte de autocompletado, diálogo modal nativo para recuperación de contraseña y acceso directo a las plantillas de cada estilo.
- **8 paletas de diseño con soporte Sistema / Claro / Oscuro:** 1 diseño propio (*Aurora Cobalto*) + 7 diseños equivalentes en Tailwind CSS a las paletas de referencia (`Carmesí Rosa`, `Obsidiana Mono`, `Violeta Neón`, `Océano Abisal`, `Bruma Sakura`, `Bosque Esmeralda` y `Acero Nocturno`).
- **8 plantillas interactivas de controles UI (`/plantilla/:themeId`):** campos de texto, selector estilizado, checkboxes (con estado indeterminado), radio buttons, switches, rango/progreso, tabla responsiva y ordenable, alertas y modal nativo.
- **Skill de proyecto (`.agents/skills/frontend-design`):** guía de diseño frontend instalada a nivel de workspace.

## Estructura del proyecto (`jsoft-login/src/app`)

```text
src/app/
├── core/                  # Piezas únicas y globales (auth, models, services)
├── shared/                # Componentes y utilidades reutilizables
├── features/              # Módulos funcionales (auth, templates) con lazy loading
├── app.component.ts
├── app.config.ts
└── app.routes.ts
```

## Cómo ejecutarlo localmente

```bash
cd jsoft-login
npm install
npm start
```

Luego abre `http://localhost:4200/` en tu navegador.
