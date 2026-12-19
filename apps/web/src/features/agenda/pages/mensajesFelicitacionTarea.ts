import type { Pictogram } from '@agenda/shared';
import { filtrarPictogramas, listarPictogramas } from '../../../lib/api/pictograms';
import type { IconoRefuerzo } from '../../../components/ui/IconoRefuerzo';
import type { MensajeRefuerzoProps } from '../../../components/ui/MensajeRefuerzo';

export type TipoLogroAgenda = 'tarea_completada';

export type FelicitacionAgenda = Required<
  Pick<
    MensajeRefuerzoProps,
    'titulo' | 'descripcion' | 'icono' | 'iconoBoton' | 'pictogramaSrc' | 'pictogramaAlt' | 'textoBoton'
  >
>;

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

  if (tipo === 'tarea_completada') {

    let detalle = 'Has completado esta tarea con calma.';

    if (actividadLimpia) {

      detalle = `Has completado "${actividadLimpia}".`;

    }

    return {

      titulo: '¡Muy bien hecho!',
      descripcion: `${detalle} Vas por buen camino.`,
      icono: 'tick',
      iconoBoton: 'siguiente',
      pictogramaSrc: src,
      pictogramaAlt: alt,
      textoBoton: 'Siguiente tarea',

    };
  }

  let detalleTarea = '¡Has terminado la tarea!';

  if (actividadLimpia) {

    detalleTarea = `Has terminado "${actividadLimpia}".`;

  }

  return {
    titulo: '¡Felicidades por tu esfuerzo!',
    descripcion: `${detalleTarea} Ya puedes pasar a lo siguiente.`,
    icono: 'trofeo',
    iconoBoton: 'siguiente',
    pictogramaSrc: src,
    pictogramaAlt: alt,
    textoBoton: 'Continuar',
  };

}