/**
 * Escalas de color del sistema de diseño (docs/plan-implementacion.md, sección 8).
 * Única fuente de verdad de los colores: el resto del código usa estas constantes o el tema de MUI.
 */
export const primaryScale = {
  50: "#f2f8fe",
  100: "#e4f1fc",
  200: "#c4e3fc",
  300: "#94cefb",
  400: "#5cb5f7",
  500: "#3498db", // Curious Blue — color de marca
  600: "#2584c1",
  700: "#1e699a",
  800: "#1c5881",
  900: "#204967",
  950: "#102f45",
} as const;

export const secondaryScale = {
  50: "#fff8ee",
  100: "#ffedd6",
  200: "#ffd9a7",
  300: "#ffc47b",
  400: "#ffb15c",
  500: "#f39e49",
  600: "#c97b26", // Brandy Punch — color de marca
  700: "#a46011",
  800: "#854c03",
  900: "#6a4117",
  950: "#3d2102",
} as const;

/** Color neutro del sistema; coincide con el tono 600 de `grey` de MUI. */
export const neutral = "#737373" as const;

export const brandColors = {
  primary: primaryScale[500],
  secondary: secondaryScale[600],
  neutral,
} as const;

/**
 * Colores elegibles para proyectos y etiquetas (ColorPicker): tonos de las dos escalas de marca,
 * el neutral y unos pocos complementarios para distinguir más categorías.
 */
export const COLOR_OPTIONS: readonly string[] = [
  primaryScale[400],
  primaryScale[500],
  primaryScale[700],
  primaryScale[900],
  secondaryScale[400],
  secondaryScale[600],
  secondaryScale[700],
  secondaryScale[900],
  neutral,
  "#2f855a", // verde
  "#6b46c1", // morado
  "#c53030", // rojo
];

/** Tonos accesibles (≥ 4,5:1 con texto blanco) usados como `main` en MUI (decisión 4). */
export const accessibleColors = {
  primary: primaryScale[700],
  secondary: secondaryScale[700],
} as const;
