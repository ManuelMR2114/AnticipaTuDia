import { useEffect, useMemo, useState } from 'react';
import type { Pictogram } from '../../../../../../packages/shared/dist/pictograms';
import type { SubtareaDraft, TareaAgenda } from './estadoAgenda';

interface TareaEnCursoViewProps {
  tarea: TareaAgenda;
  pictogramasPorId?: Record<string, Pictogram>;
  segundosIniciales?: number;
  onPausarTarea?: (info: {
    tituloPaso: string;
    pictogramaId?: string;
    tiempoFormateado: string;
    segundosAcumulados: number;
  }) => void;
  onFinalizarTarea: () => void;
  onCancelar: () => void;
}

function formatearCronometro(segundosTotales: number): string {
  const horas = Math.floor(segundosTotales / 3600);
  const minutos = Math.floor((segundosTotales % 3600) / 60);
  const segundos = segundosTotales % 60;
  return [horas, minutos, segundos].map((n) => String(n).padStart(2, '0')).join(':');
}

export function TareaEnCursoView({
  tarea,
  pictogramasPorId = {},
  segundosIniciales = 0,
  onPausarTarea,
  onFinalizarTarea,
  onCancelar,
}: TareaEnCursoViewProps) {
  const subtareas: SubtareaDraft[] = tarea.subtareas ?? [];
  const tieneSubtareas = subtareas.length > 0;

  const [indiceSubtarea, setIndiceSubtarea] = useState(0);
  const [pausada, setPausada] = useState(false);
  const [segundos, setSegundos] = useState(segundosIniciales);

  useEffect(() => {
    setIndiceSubtarea(0);
    setPausada(false);
    setSegundos(segundosIniciales);
  }, [tarea.id, segundosIniciales]);

  useEffect(() => {
    if (pausada) return;
    const intervalo = window.setInterval(() => {
      setSegundos((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(intervalo);
  }, [pausada]);

  const subtareaActiva = tieneSubtareas ? subtareas[indiceSubtarea] : undefined;

  const tituloMostrado = subtareaActiva ? subtareaActiva.titulo : tarea.titulo;
  const descripcionMostrada = subtareaActiva
    ? subtareaActiva.descripcion
    : tarea.descripcion;
  const pictogramaIdMostrado = subtareaActiva
    ? subtareaActiva.pictogramaId
    : tarea.pictogramaId;

  const pictogramaMostrado = useMemo(() => {
    if (!pictogramaIdMostrado) return undefined;
    return pictogramasPorId[pictogramaIdMostrado];
  }, [pictogramaIdMostrado, pictogramasPorId]);

  const mostrarAnterior = tieneSubtareas && indiceSubtarea > 0;
  const mostrarSiguiente = tieneSubtareas && indiceSubtarea < subtareas.length - 1;
  const esUltimoPaso = !tieneSubtareas || indiceSubtarea === subtareas.length - 1;

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between px-6 py-4 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-20">
        <div className="flex items-center gap-5 min-w-0">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-16 h-16 object-contain shrink-0"
          />
          <h1 className="text-4xl font-bold text-gray-900 truncate">Tarea en curso</h1>
        </div>
      </header>

      <main className="flex-1 min-h-0 max-w-2xl w-full mx-auto flex flex-col items-center justify-center text-center gap-3 px-4">
        {/* Título de la tarea + Paso X de Y sin recuadro */}
        <div className="space-y-0.5">
          <p className="text-2xl font-bold text-gray-900 truncate">{tarea.titulo}</p>
          {tieneSubtareas && (
            <p className="text-lg font-semibold text-gray-700">
              Paso {indiceSubtarea + 1} de {subtareas.length}
            </p>
          )}
        </div>

        {/* Pictograma */}
        {pictogramaMostrado?.imageUrl ? (
          <img
            src={pictogramaMostrado.imageUrl}
            alt={pictogramaMostrado.name}
            className="w-24 h-24 rounded-2xl object-contain bg-white border-2 border-gray-800 p-1.5 shadow-xs shrink-0"
          />
        ) : pictogramaMostrado?.name ? (
          <div className="w-24 h-24 rounded-2xl bg-white border-2 border-gray-800 flex items-center justify-center text-base font-extrabold text-gray-900 px-2 shrink-0">
            {pictogramaMostrado.name}
          </div>
        ) : (
          <div className="w-24 h-24 shrink-0" aria-hidden="true" />
        )}

        {/* Título y descripción del paso */}
        <div className="space-y-0.5 max-w-xl min-h-[60px] flex flex-col justify-center">
          <h2 className="text-3xl font-extrabold text-gray-900 break-words">
            {tituloMostrado}
          </h2>
          {descripcionMostrada && (
            <p className="text-base text-gray-800 break-words">{descripcionMostrada}</p>
          )}
        </div>

        {/* Tiempo */}
        <div
          aria-label="Tiempo transcurrido"
          className="text-4xl font-mono font-extrabold text-gray-900 tracking-wider"
        >
          {formatearCronometro(segundos)}
        </div>

        {/* Controles fijos para que nunca salte el layout */}
        <div className="flex flex-col items-center gap-3 pt-1 w-full">
          {/* Fila 1: Anterior / Siguiente más estrechos en huecos estáticos */}
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              disabled={!mostrarAnterior}
              onClick={() => setIndiceSubtarea((prev) => Math.max(0, prev - 1))}
              className={`w-28 py-1.5 px-3 rounded-xl bg-white text-gray-900 border-2 border-gray-800 text-sm font-bold transition ${
                mostrarAnterior
                  ? 'hover:bg-gray-100 active:scale-[0.98] cursor-pointer'
                  : 'invisible pointer-events-none'
              }`}
            >
              ← Anterior
            </button>

            <button
              type="button"
              disabled={!mostrarSiguiente}
              onClick={() =>
                setIndiceSubtarea((prev) => Math.min(subtareas.length - 1, prev + 1))
              }
              className={`w-28 py-1.5 px-3 rounded-xl bg-white text-gray-900 border-2 border-gray-800 text-sm font-bold transition ${
                mostrarSiguiente
                  ? 'hover:bg-gray-100 active:scale-[0.98] cursor-pointer'
                  : 'invisible pointer-events-none'
              }`}
            >
              Siguiente →
            </button>
          </div>

          {/* Fila 2: Pausar/Continuar y Cancelar más notorios y de igual ancho */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (onPausarTarea) {
                  setPausada(true);
                  onPausarTarea({
                    tituloPaso: tituloMostrado,
                    pictogramaId: pictogramaIdMostrado,
                    tiempoFormateado: formatearCronometro(segundos),
                    segundosAcumulados: segundos,
                  });
                  return;
                }
                setPausada((prev) => !prev);
              }}
              className="w-44 py-3 px-4 rounded-xl bg-[#FBE7B4] hover:bg-[#F5DC9B] active:scale-[0.98] text-gray-950 border-2 border-[#C69738] text-xl font-extrabold transition cursor-pointer"
            >
              {pausada ? 'Continuar' : 'Pausar'}
            </button>

            <button
              type="button"
              onClick={onCancelar}
              className="w-44 py-3 px-4 rounded-xl bg-[#F2B08A] hover:bg-[#E79E74] active:scale-[0.98] text-gray-950 border-2 border-[#C9855E] text-xl font-extrabold transition cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          {/* Fila 3: Finalizar en hueco estático (letra más grande y en negrita) */}
          <div className="flex items-center justify-center pt-0.5">
            <button
              type="button"
              disabled={!esUltimoPaso}
              onClick={onFinalizarTarea}
              className={`w-64 py-3 px-6 rounded-xl bg-[#95C2B2] text-gray-950 border-2 border-[#6A9988] text-2xl font-extrabold shadow-xs transition ${
                esUltimoPaso
                  ? 'hover:bg-[#7FB3A1] active:scale-[0.98] cursor-pointer'
                  : 'invisible pointer-events-none'
              }`}
            >
              Finalizar
            </button>
          </div>
        </div>
      </main>

      <div className="h-4 shrink-0" aria-hidden="true" />
    </div>
  );
}