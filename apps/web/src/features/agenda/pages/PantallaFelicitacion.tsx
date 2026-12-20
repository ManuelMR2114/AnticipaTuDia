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

// Definimos la pantalla completa de felicitación que aparece al terminar una tarea, con todo en grande
// para que el alumno lo vea y lo entienda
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

  // se lleva el foco al botón al abrir la pantalla, así con teclado basta pulsar Intro
  // y el lector de pantalla no se queda en una vista que ya no existe
  useEffect(() => {
    botonRef.current?.focus();
  }, []);

  return (
    <main className="h-screen w-screen overflow-y-auto bg-[#F7F4E9] select-none">
      {/* role="status" para que se anuncie la felicitación sin interrumpir bruscamente */}
      <div
        role="status"
        aria-live="polite"
        className="mx-auto flex min-h-full max-w-4xl flex-col items-center justify-center gap-6 p-6 text-center"
      >
        {/* Pictograma que el alumno reconoce primero */}
        <img
          src={pictogramaSrc}
          alt={pictogramaAlt}
          className="size-pic-principal shrink-0 rounded-3xl border-2 border-black/10 bg-white object-contain p-3 shadow-sm"
        />

        {/* el tick o la copa va junto al título, grande y en verde */}
        <div className="flex items-center justify-center gap-4 text-emerald-700">
          <div className="size-pic-miniatura shrink-0">
            {/* size-full! anula el tamaño por defecto del icono para llenar su caja */}
            <Icono icono={icono} className="size-full!" />
          </div>
          <h1 className="text-5xl font-bold leading-tight text-emerald-950">{titulo}</h1>
        </div>

        <p className="max-w-3xl text-3xl leading-relaxed text-gray-900">{descripcion}</p>

        <button
          ref={botonRef}
          type="button"
          onClick={onContinuar}
          className="anillo-foco mt-4 inline-flex items-center justify-center gap-3 rounded-2xl border-2 border-emerald-700 bg-emerald-700 px-10 py-5 text-3xl font-bold text-white shadow-sm hover:bg-emerald-800"
        >
          {/* HU-69: el pictograma de «continuar» delante del texto */}
          <PictogramaNavegacion accion="continuar" className="rounded-lg bg-white" />
          {textoBoton}
          <Icono icono={iconoBoton} />
        </button>
      </div>
    </main>
  );
}