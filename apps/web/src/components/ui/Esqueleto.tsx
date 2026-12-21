import type { ReactNode } from 'react';

// Esqueletos de carga: mientras llegan los datos se pinta la forma de la pantalla
// real, en el mismo sitio y con las mismas medidas, para que nada salte al cargar.

/** Bloque gris que late suavemente; quieto si el usuario ha pedido reducir el movimiento. */
export function Bloque({ className }: { className: string }) {
  return <span aria-hidden="true" className={`block rounded-lg bg-black/10 motion-safe:animate-pulse ${className}`} />;
}

/**
 * Contenedor del esqueleto: lo anuncia como carga a los lectores de pantalla
 * (con el texto que se le pase) y oculta los bloques, que son solo decoración.
 */
export function EsqueletoCarga({ texto, children }: { texto: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{texto}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}
