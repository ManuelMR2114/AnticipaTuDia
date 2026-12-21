import type { Pictogram } from '@agenda/shared';
import type { TareaAgenda } from './estadoAgenda';
import BotonPictograma from '../../../components/ui/BotonPictograma';

interface ComenzarTareaViewProps {
  tarea: TareaAgenda;
  pictograma?: Pictogram;
  onEmpezar: () => void;
  onMasTarde: () => void;
}

export function ComenzarTareaView({
  tarea,
  pictograma,
  onEmpezar,
  onMasTarde,
}: ComenzarTareaViewProps) {
  return (
    <div className="h-screen w-screen overflow-hidden bg-fondo flex flex-col justify-between p-6 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-24">
        <div className="flex items-center gap-5 min-w-0">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-20 h-20 object-contain shrink-0"
          />
          <h1 className="text-4xl font-bold text-gray-900 truncate">Iniciar tarea</h1>
        </div>
      </header>

      <main className="flex-1 min-h-0 max-w-2xl w-full mx-auto flex flex-col items-center justify-center text-center gap-4 px-4">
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
          <p className="text-2xl font-bold text-gray-800">¿Comenzar la tarea?</p>
          <h2 className="text-4xl font-extrabold text-gray-900 break-words">{tarea.titulo}</h2>
          <p className="text-lg font-semibold text-gray-700">{tarea.diaTiempo}</p>
          {tarea.descripcion && (
            <p className="text-lg text-gray-800 pt-1 break-words">{tarea.descripcion}</p>
          )}
        </div>

        <div className="flex items-stretch justify-center gap-4 pt-2">
          <BotonPictograma
            accion="iniciar"
            onClick={onEmpezar}
            className="anillo-foco min-w-36 py-2.5 px-5 rounded-2xl active:scale-[0.98] text-white border-2 font-extrabold text-lg shadow-xs transition cursor-pointer bg-azul-oscuro hover:opacity-95 border-acento [&>img]:rounded-lg [&>img]:bg-white"
          />
          <BotonPictograma
            accion="masTarde"
            onClick={onMasTarde}
            className="anillo-foco min-w-36 py-2.5 px-5 rounded-2xl active:scale-[0.98] text-gray-950 border-2 font-extrabold text-lg shadow-xs transition cursor-pointer bg-white hover:bg-gray-100 border-borde"
          />
        </div>
      </main>

      <div className="h-6 shrink-0" aria-hidden="true" />
    </div>
  );
}