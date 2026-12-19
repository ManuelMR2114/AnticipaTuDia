import type { ReactNode } from 'react';

// Para los iconos junto a los mensajes de refuerzo para las personas que no saben leer

// Iconos disponibles para los mensajes de refuerzo
export type IconoRefuerzo = 'tick' | 'trofeo' | 'siguiente' | 'reintentar' | 'error';

// Para dibujar cada icono utilizando path.  
const DibujoIcono: Record<IconoRefuerzo, ReactNode> = {
  // círculo con tick: "¡Muy bien hecho!"
  tick: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m8 12.5 3 3 5-6" />
    </>
  ),
  // copa: "¡Felicidades por tu esfuerzo!"
  trofeo: (
    <>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </>
  ),
  
  // flecha: botones "Siguiente tarea" y "Continuar"
  siguiente: (
    <>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </>
  ),
  // flecha circular: botón "Intentar de nuevo"
  reintentar: (
    <>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </>
  ),
  // Icono de error
  error: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </>
  )
};

interface IconoProps {
  icono: IconoRefuerzo;
  // tamaño del icono 
  tamano?: string;
  // clases extra (color, márgenes)
  className?: string;
}

export function Icono({ icono, tamano = 'size-pic-icono', className = '' }: IconoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${tamano} shrink-0 ${className}`}
      aria-hidden="true"
    >
      {DibujoIcono[icono]}
    </svg>
  );
}