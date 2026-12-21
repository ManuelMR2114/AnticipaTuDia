import type { Pictogram } from '@agenda/shared';
import type { TareaAgenda } from './estadoAgenda';
import BotonPictograma from '../../../components/ui/BotonPictograma';

interface PausarContinuarViewProps {
  tarea: TareaAgenda;
  tituloPaso: string;
  pictograma?: Pictogram;
  tiempoFormateado: string;
  onContinuar: () => void;
  onCancelar: () => void;
}

export function PausarContinuarView({
  tarea,
  tituloPaso,
  pictograma,
  tiempoFormateado,
  onContinuar,
  onCancelar,
}: PausarContinuarViewProps) {
  return (
    <div className="h-screen w-screen overflow-hidden bg-fondo flex flex-col justify-between p-6 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-20">
        <div className="flex items-center gap-5 min-w-0">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-16 h-16 object-contain shrink-0"
          />
          <h1 className="text-4xl font-bold text-gray-900 truncate">Tarea en pausa</h1>
        </div>
      </header>

      <main className="flex-1 min-h-0 max-w-2xl w-full mx-auto flex flex-col items-center justify-center text-center gap-3.5 px-4">
        <p className="text-xl font-bold text-gray-700 truncate max-w-full">{tarea.titulo}</p>

        {pictograma?.imageUrl ? (
          <img
            src={pictograma.imageUrl}
            alt={pictograma.name}
            className="size-pic-principal rounded-2xl object-contain bg-white border-2 border-borde p-3 shadow-xs shrink-0"
          />
        ) : pictograma?.name ? (
          <div className="size-pic-principal rounded-2xl bg-white border-2 border-borde flex items-center justify-center text-xl font-extrabold text-gray-900 px-2 shrink-0">
            {pictograma.name}
          </div>
        ) : null}

        <div className="space-y-1 max-w-xl">
          <p className="text-2xl font-bold text-gray-800">¿Continuar con la tarea?</p>
          <h2 className="text-3xl font-extrabold text-gray-900 break-words">{tituloPaso}</h2>
        </div>

        <div
          aria-label="Tiempo transcurrido en pausa"
          className="text-3xl font-mono font-extrabold text-gray-900 tracking-wider"
        >
          {tiempoFormateado}
        </div>

        <div className="flex items-stretch justify-center gap-4 pt-2">
          <BotonPictograma
            accion="continuar"
            onClick={onContinuar}
            className="anillo-foco min-w-36 py-2.5 px-5 rounded-2xl active:scale-[0.98] text-gray-950 border-2 font-extrabold text-lg shadow-xs transition cursor-pointer bg-amarillo-pastel hover:opacity-95 border-acento"
          />
          <BotonPictograma
            accion="cancelar"
            onClick={onCancelar}
            className="anillo-foco min-w-36 py-2.5 px-5 rounded-2xl active:scale-[0.98] text-gray-950 border-2 font-extrabold text-lg shadow-xs transition cursor-pointer bg-tarjeta-3 hover:opacity-95 border-tarjeta-3-borde"
          />
        </div>
      </main>

      <div className="h-4 shrink-0" aria-hidden="true" />
    </div>
  );
}