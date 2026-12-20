import type { SubtaskMediaType } from '@agenda/shared';

// Enlace de apoyo de un paso: una foto, un vídeo o un audio (solo enlaces, no se suben archivos).

export const ETIQUETA_TIPO_MULTIMEDIA: Record<SubtaskMediaType, string> = {
  image: 'Foto',
  video: 'Vídeo',
  audio: 'Audio',
};

const LONGITUD_MAXIMA = 2048;

/**
 * Valida el enlace y el tipo de un paso, como hace la API. Vacío es válido (no hay
 * contenido). Devuelve el mensaje de error o null si vale.
 */
export function validarMultimedia(url: string | undefined, tipo: SubtaskMediaType | undefined): string | null {
  const enlace = url?.trim() ?? '';
  if (!enlace) return null;
  if (!tipo) return 'Elige si el enlace es una foto, un vídeo o un audio.';
  if (enlace.length > LONGITUD_MAXIMA) return 'El enlace es demasiado largo.';
  let direccion: URL;
  try {
    direccion = new URL(enlace);
  } catch {
    return 'El enlace no es válido. Cópialo entero, empezando por https://';
  }
  if (direccion.protocol !== 'https:') return 'El enlace tiene que empezar por https://';
  return null;
}

/**
 * Si es un vídeo de YouTube, la dirección para incrustarlo (sin cookies de seguimiento).
 * Para cualquier otro enlace devuelve null y se usa un reproductor <video> normal.
 */
export function enlaceYoutubeIncrustado(url: string): string | null {
  let direccion: URL;
  try {
    direccion = new URL(url);
  } catch {
    return null;
  }
  const host = direccion.hostname.replace(/^(www\.|m\.)/, '');
  let id: string | null = null;
  if (host === 'youtu.be') {
    id = direccion.pathname.slice(1);
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (direccion.pathname === '/watch') id = direccion.searchParams.get('v');
    else {
      const partes = direccion.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/);
      id = partes?.[1] ?? null;
    }
  }
  if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
  return `https://www.youtube-nocookie.com/embed/${id}`;
}
