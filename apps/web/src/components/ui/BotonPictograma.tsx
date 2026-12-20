import type { ButtonHTMLAttributes } from 'react';
import {
  PICTOGRAMAS_NAVEGACION,
  rutaPictogramaNavegacion,
  type AccionNavegacion,
} from './pictogramasNavegacion';

// HU-69: botón de navegación donde manda el pictograma y el texto es un apoyo
// pequeño debajo (o al lado). Cada pantalla decide colores y bordes con className.

// Tamaños grandes a propósito: el pictograma es lo que el alumno reconoce primero.
const TAMANO_PICTOGRAMA = {
  pequeno: 'size-pic-lista',
  normal: 'size-pic-miniatura',
  grande: 'size-pic-principal',
} as const;

export type TamanoPictograma = keyof typeof TAMANO_PICTOGRAMA;

interface PictogramaNavegacionProps {
  accion: AccionNavegacion;
  tamano?: TamanoPictograma;
  className?: string;
}

/**
 * Solo la imagen. Es decorativa (alt vacío): el nombre accesible lo da el texto
 * o el aria-label del control que la contiene, y así no se lee dos veces.
 */
export function PictogramaNavegacion({
  accion,
  tamano = 'normal',
  className = '',
}: PictogramaNavegacionProps) {
  return (
    <img
      src={rutaPictogramaNavegacion(accion)}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`${TAMANO_PICTOGRAMA[tamano]} shrink-0 object-contain ${className}`}
    />
  );
}

interface BotonPictogramaProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  accion: AccionNavegacion;
  /** Texto de apoyo; por defecto el del catálogo ("Empezar", "Pausar"...). */
  texto?: string;
  tamano?: TamanoPictograma;
  /** vertical: pictograma encima del texto. horizontal: texto a la derecha. */
  orientacion?: 'vertical' | 'horizontal';
}

export default function BotonPictograma({
  accion,
  texto = PICTOGRAMAS_NAVEGACION[accion].texto,
  tamano = 'normal',
  orientacion = 'vertical',
  type = 'button',
  className = '',
  ...props
}: BotonPictogramaProps) {
  const disposicion =
    orientacion === 'vertical' ? 'flex-col gap-1 text-center' : 'flex-row gap-3 text-left';

  return (
    <button
      type={type}
      className={`anillo-foco inline-flex items-center justify-center ${disposicion} ${className}`}
      {...props}
    >
      <PictogramaNavegacion accion={accion} tamano={tamano} />
      <span className="leading-tight">{texto}</span>
    </button>
  );
}
