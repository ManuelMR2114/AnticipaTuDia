import { useEffect, useRef } from 'react';
import { Icono, type IconoRefuerzo } from '../../../components/ui/IconoRefuerzo';
import { PictogramaNavegacion } from '../../../components/ui/BotonPictograma';

interface PantallaFelicitacionProps {
  titulo: string;
  descripcion: string;
  icono: IconoRefuerzo;
  iconoBoton: IconoRefuerzo;
  pictogramaSrc: string;
  pictogramaAlt: string;
  textoBoton: string;
  // el alumno pulsa el botón y vuelve a la agenda
  onContinuar: () => void;
}

export function PantallaFelicitacion({
  titulo,
  descripcion,
  icono,
  iconoBoton,
  pictogramaSrc,
  pictogramaAlt,
  textoBoton,
  onContinuar,
}: PantallaFelicitacionProps) {
  const botonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    botonRef.current?.focus();
  }, []);

  return (
    <main className="h-screen w-screen overflow-y-auto bg-fondo select-none">
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex min-h-full max-w-4xl flex-col items-center justify-center gap-6 p-6 text-center"
      >
        <img
          src={pictogramaSrc}
          alt={pictogramaAlt}
          className="size-pic-principal shrink-0 rounded-3xl border-2 border-borde/30 bg-white object-contain p-3 shadow-sm"
        />

        <div className="flex items-center justify-center gap-4 text-azul-oscuro">
          <div className="size-pic-miniatura shrink-0">
            <Icono icono={icono} className="size-full!" />
          </div>
          <h1 className="text-5xl font-bold leading-tight text-gray-900">{titulo}</h1>
        </div>

        <p className="max-w-3xl text-3xl leading-relaxed text-gray-900">{descripcion}</p>

        <button
          ref={botonRef}
          type="button"
          onClick={onContinuar}
          className="anillo-foco mt-4 inline-flex items-center justify-center gap-3 rounded-2xl border-2 border-acento bg-azul-oscuro px-10 py-5 text-3xl font-bold text-white shadow-sm hover:opacity-95"
        >
          <PictogramaNavegacion accion="continuar" className="rounded-lg bg-white" />
          {textoBoton}
          <Icono icono={iconoBoton} />
        </button>
      </div>
    </main>
  );
}