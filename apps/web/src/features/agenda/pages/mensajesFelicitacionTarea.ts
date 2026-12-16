import type { Pictogram } from '@agenda/shared';
import { filtrarPictogramas, listarPictogramas } from '../../../lib/api/pictograms';

export type TipoLogroAgenda = 'tarea_completada' | 'paso_completado';

export interface FelicitacionAgenda {
  titulo: string;
  descripcion: string;
  pictogramaSrc: string;
  pictogramaAlt: string;
  textoBoton: string;
}

export async function obtenerPictogramaConfeti(): Promise<{ src: string; alt: string }> {
  try {
    const res = await listarPictogramas();

    if (!res.ok) {

      return { src: '/girl.png', alt: 'Confeti' };

    }

    const lista: Pictogram[] = await res.json();
    const pic = filtrarPictogramas(lista, 'Confeti')[0];

    if (pic?.imageUrl) {

      return { src: pic.imageUrl, alt: pic.name || 'Confeti' };

    }

    return { src: '/girl.png', alt: 'Confeti' };

  } catch (error) {

    console.warn('No se pudo cargar el pictograma Confeti, usando respaldo:', error);
    return { src: '/girl.png', alt: 'Confeti' };
    
  }
}

export async function obtenerMensajeFelicitacionAgenda(
  tipo: TipoLogroAgenda,
  nombreActividad?: string
): Promise<FelicitacionAgenda> {

  const { src, alt } = await obtenerPictogramaConfeti();

  let actividadLimpia = '';

  if (nombreActividad) {
    actividadLimpia = nombreActividad.trim();

  }

  if (tipo === 'paso_completado') {

    let detalle = 'Has completado este paso con calma.';

    if (actividadLimpia) {

      detalle = `Has completado "${actividadLimpia}".`;

    }

    return {

      titulo: '¡Muy bien hecho!',
      descripcion: `${detalle} Vas por buen camino.`,
      pictogramaSrc: src,
      pictogramaAlt: alt,
      textoBoton: 'Siguiente paso',

    };
  }

  let detalleTarea = '¡Has terminado la tarea!';

  if (actividadLimpia) {

    detalleTarea = `Has terminado "${actividadLimpia}".`;

  }

  return {

    titulo: '¡Felicidades por tu esfuerzo!',
    descripcion: `${detalleTarea} Ya puedes pasar a lo siguiente.`,
    pictogramaSrc: src,
    pictogramaAlt: alt,
    textoBoton: 'Continuar',

  };
}