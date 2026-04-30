# ◈ Colorfly Studio — Generador de Paletas

> MVP de herramienta web para generación rápida de paletas de colores, desarrollado para el equipo creativo de Colorfly Studio.

---

## Vista previa

La aplicación genera paletas de colores aleatorias con soporte para formatos HEX, HSL y RGBA. Los colores pueden bloquearse para preservarlos al regenerar, copiarse al portapapeles con un clic y guardarse en el historial persistente.

---

## Funcionalidades

### MVP 
- [x] Botón **"Generar paleta"** operativo
- [x] Generación de colores aleatorios en formato **HEX**, **HSL** y **RGBA**
- [x] Selección de tamaño de paleta: **6, 8 o 9 colores**
- [x] Visualización de cada color con su código
- [x] **Microfeedback** via toast (confirmación de copia, guardado, etc.)
- [x] HTML semántico (`<header>`, `<main>`, `<section>`, `<footer>`, `<fieldset>`, `<legend>`)
- [x] Accesibilidad básica (labels asociados, contraste suficiente, foco visible, `aria-live`, `aria-pressed`)

### Extra credit
- [x] **Bloqueo de colores** — cada swatch tiene un botón 🔒 para fijar el color
- [x] **Guardado en localStorage** — guarda hasta 20 paletas con historial restaurable
- [x] **Animaciones sutiles** — entrada escalonada de swatches, spring en generación, pop en botones
- [x] **Copiar HEX al portapapeles** — clic en cualquier swatch copia el código HEX
- [x] **Mejoras de UI** — tema oscuro editorial, tipografía Syne + DM Mono, grain texture, glassmorphism en header

---

## Estructura de archivos

```
colorfly-studio/
├── index.html    → Estructura semántica HTML5
├── styles.css    → Tokens de diseño, layout, componentes, animaciones
├── app.js        → Lógica JS: generación, eventos, clipboard, localStorage
└── README.md     → Documentación del proyecto
```

---

## Cómo usar

### Localmente

```bash
# Clonar el repositorio
git clone https://github.com/TU_USUARIO/colorfly-studio.git

# Abrir directamente en el navegador
open index.html
# o con extensión Live Server en VS Code
```

No requiere dependencias, build tools ni servidor. Es 100% estático.

### En GitHub Pages

1. Subir los archivos al repositorio (rama `main`)
2. Ir a **Settings → Pages**
3. Seleccionar **Branch: main / root**
4. Guardar — la URL pública estará disponible en segundos

---

## Atajos de teclado

| Acción | Atajo |
|---|---|
| Generar nueva paleta | `G` (fuera de inputs) |
| Copiar color | `Enter` o `Espacio` sobre un swatch enfocado |
| Bloquear/desbloquear | Clic en el ícono 🔒 del swatch |

---

## Decisiones técnicas

- **Sin frameworks**: HTML, CSS y JavaScript vanilla para cumplir con el stack requerido y mantener el bundle a cero.
- **Generación HSL**: Los colores se generan internamente en HSL (H: 0–359, S: 45–90%, L: 35–70%) para garantizar saturación y visibilidad suficientes, y luego se convierten a HEX/RGBA para la visualización.
- **localStorage**: Se usa `JSON.parse/stringify` sobre una clave fija (`colorfly_history`). Se limita a 20 paletas para evitar sobrecarga.
- **aria-live**: La grilla de paletas tiene `aria-live="polite"` para anunciar cambios a lectores de pantalla sin interrumpir.
- **Colores bloqueados**: Se mantienen en un `Set` de índices. Al regenerar, solo se crean colores nuevos para los índices no bloqueados.

---


## Autor

Desarrollado como Proyecto Integrador Full Stack — Colorfly Studio  
Stack: HTML5 · CSS3 · JavaScript ES6+ · Git · GitHub Pages
