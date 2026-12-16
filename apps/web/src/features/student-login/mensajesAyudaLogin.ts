import type { Pictogram } from '@agenda/shared';
import { filtrarPictogramas, listarPictogramas } from '../../lib/api/pictograms';

export type TipoCredencialEstudiante = 'contrasena' | 'codigo' | 'patron' | 'pictogramas';

export interface AyudaLoginEstudiante {
  titulo: string;
  descripcion: string;
  pictogramaSrc: string;
  pictogramaAlt: string;
  textoBoton: string;
}

export async function obtenerPictogramaAyuda(): Promise<{ src: string; alt: string }> {
  try {

    const res = await listarPictogramas();

    if (!res.ok) {
      return { src: '/girl.png', alt: 'Ayuda' };
    }

    const lista: Pictogram[] = await res.json();
    const pic = filtrarPictogramas(lista, 'Ayuda')[0];

    if (pic?.imageUrl) {
      return { src: pic.imageUrl, alt: pic.name || 'Ayuda' };
    }

    return { src: '/girl.png', alt: 'Ayuda' };

  } catch (error) {

    console.warn('No se pudo cargar el pictograma de ayuda, usando respaldo:', error);
    return { src: '/girl.png', alt: 'Ayuda' };

  }
}

export async function obtenerMensajeAyudaLogin(

  tipo: TipoCredencialEstudiante,
  intentos = 1

): Promise<AyudaLoginEstudiante> {

  const { src, alt } = await obtenerPictogramaAyuda();

  const pistas: Record<TipoCredencialEstudiante, string> = {
    
    contrasena: 'Revisa la contraseña con calma y vuelve a intentarlo.',
    codigo: 'Comprueba cada número del código y prueba de nuevo.',
    patron: 'Sigue el orden del patrón y vuelve a intentarlo.',
    pictogramas: 'Revisa el orden de los pictogramas elegidos.',

  };

  return {

    titulo: intentos >= 3 ? 'Vamos paso a paso' : 'Casi lo tienes',
    descripcion: `${pistas[tipo]} ${intentos >= 3 ? 'Si necesitas ayuda, avisa a tu tutor.' : ''}`.trim(),
    pictogramaSrc: src,
    pictogramaAlt: alt,
    textoBoton: 'Intentar de nuevo',

  };
}