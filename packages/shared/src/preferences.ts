// Los tamaños coinciden con los de AccesibilidadProvider (data-texto en <html>).
export const TEXT_SIZES = ['normal', 'grande', 'muy-grande'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const FONTS = [
  'sansation',
  'noto-sans-negrita',
  'noto-sans',
  'opendyslexic',
  'atkinson-hyperlegible',
  'lexend',
  'comic-sans',
  'andika',
  'nunito',
] as const;
export type Font = (typeof FONTS)[number];

// 3 paletas distintas guardadas en BD/API.
export const PALETTES = ['suave', 'bosque', 'oceano'] as const;
export type Palette = (typeof PALETTES)[number];

/** Preferencias de accesibilidad de un alumno (HU-60). */
export interface AccessibilityPreferences {
  studentId: string;
  textSize: TextSize;
  font: Font;
  palette: Palette;
}

/** Parche: solo se modifica lo que viene en la petición. */
export type UpdateAccessibilityPreferencesRequest = Partial<
  Omit<AccessibilityPreferences, 'studentId'>
>;