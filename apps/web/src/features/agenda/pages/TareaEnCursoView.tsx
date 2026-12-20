import { useEffect, useMemo, useState } from 'react';
import type { Pictogram } from '@agenda/shared';
import type { SubtareaDraft, TareaAgenda } from './estadoAgenda';
import BotonPictograma from '../../../components/ui/BotonPictograma';
import { MultimediaPaso } from './MultimediaPaso';

const BOTON =
  'w-32 py-2 px-2 rounded-2xl border-2 text-gray-950 text-base font-extrabold shadow-xs transition active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60';

export interface EstadoEjecucionTarea {
  indiceSubtarea: number;
  segundos: number;
  pausada: boolean;
}

interface TareaEnCursoViewProps {
  tarea: TareaAgenda;
  pictogramasPorId?: Record<string, Pictogram>;
  estadoInicial?: EstadoEjecucionTarea;
  /** El alumno pasa al paso siguiente: el actual queda hecho. */
  onCompletarPaso?: (subtareaId: string) => void;
  onFinalizarTarea: () => void;
  /** Se está guardando el final de la tarea: evita pulsar dos veces. */
  finalizando?: boolean;
  onCancelar: (estadoActual: EstadoEjecucionTarea) => void;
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
  estadoInicial,
  onCompletarPaso,
  onFinalizarTarea,
  finalizando = false,
  onCancelar,
}: TareaEnCursoViewProps) {
  const subtareas: SubtareaDraft[] = tarea.subtareas ?? [];
  const tieneSubtareas = subtareas.length > 0;

  const [indiceSubtarea, setIndiceSubtarea] = useState(estadoInicial?.indiceSubtarea ?? 0);
  const [pausada, setPausada] = useState(estadoInicial?.pausada ?? false);
  const [segundos, setSegundos] = useState(estadoInicial?.segundos ?? 0);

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

  // HU (subtareas multimedia): contenido de apoyo del paso actual
  const multimediaPaso =
    subtareaActiva?.multimediaUrl && subtareaActiva.multimediaTipo
      ? { url: subtareaActiva.multimediaUrl, tipo: subtareaActiva.multimediaTipo }
      : null;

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

      <main
        className={`flex-1 min-h-0 w-full mx-auto flex flex-col items-center justify-center text-center gap-3 px-4 ${
          multimediaPaso ? 'max-w-5xl' : 'max-w-2xl'
        }`}
      >
        {/* Título de la tarea + Paso X de Y sin recuadro */}
        <div className="space-y-0.5">
          <p className="text-2xl font-bold text-gray-900 truncate">{tarea.titulo}</p>
          {tieneSubtareas && (
            <p className="text-lg font-semibold text-gray-700">
              Paso {indiceSubtarea + 1} de {subtareas.length}
            </p>
          )}
        </div>

        {/* Pictograma y, si el paso lo tiene, su foto, vídeo o audio al lado */}
        <div className="flex items-center justify-center gap-5">
          {pictogramaMostrado?.imageUrl ? (
            <img
              src={pictogramaMostrado.imageUrl}
              alt={pictogramaMostrado.name}
              className="size-pic-principal rounded-2xl object-contain bg-white border-2 border-gray-800 p-3 shadow-xs shrink-0"
            />
          ) : pictogramaMostrado?.name ? (
            <div className="size-pic-principal rounded-2xl bg-white border-2 border-gray-800 flex items-center justify-center text-xl font-extrabold text-gray-900 px-2 shrink-0">
              {pictogramaMostrado.name}
            </div>
          ) : multimediaPaso ? null : (
            // Hueco fijo para que no salte el layout entre pasos
            <div className="size-pic-principal shrink-0" aria-hidden="true" />
          )}
          {multimediaPaso && (
            <MultimediaPaso
              key={subtareaActiva?.id}
              url={multimediaPaso.url}
              tipo={multimediaPaso.tipo}
              titulo={tituloMostrado}
            />
          )}
        </div>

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

        {/* HU-69: una sola fila de controles con pictograma. Los huecos son fijos
            para que nunca salte el layout; Siguiente y Finalizar comparten el último. */}
        <div className="flex items-stretch justify-center gap-3 pt-1 w-full">
          <BotonPictograma
            accion="anterior"
            disabled={!mostrarAnterior}
            onClick={() => setIndiceSubtarea((prev) => Math.max(0, prev - 1))}
            className={`${BOTON} bg-white border-gray-800 ${
              mostrarAnterior ? 'hover:bg-gray-100' : 'invisible pointer-events-none'
            }`}
          />

          <BotonPictograma
            accion={pausada ? 'continuar' : 'pausar'}
            onClick={() => setPausada((prev) => !prev)}
            className={`${BOTON} bg-[#FBE7B4] hover:bg-[#F5DC9B] border-[#C69738]`}
          />

          <BotonPictograma
            accion="cancelar"
            disabled={finalizando}
            onClick={() =>
              onCancelar({
                indiceSubtarea,
                segundos,
                pausada,
              })
            }
            className={`${BOTON} bg-[#F2B08A] hover:bg-[#E79E74] border-[#C9855E]`}
          />

          {esUltimoPaso ? (
            <BotonPictograma
              accion="terminar"
              texto={finalizando ? 'Guardando…' : 'Finalizar'}
              disabled={finalizando}
              onClick={onFinalizarTarea}
              className={`${BOTON} bg-[#95C2B2] hover:bg-[#7FB3A1] border-[#6A9988]`}
            />
          ) : (
            <BotonPictograma
              accion="siguiente"
              disabled={!mostrarSiguiente}
              onClick={() => {
                if (subtareaActiva) onCompletarPaso?.(subtareaActiva.id);
                setIndiceSubtarea((prev) => Math.min(subtareas.length - 1, prev + 1));
              }}
              className={`${BOTON} bg-white hover:bg-gray-100 border-gray-800`}
            />
          )}
        </div>
      </main>

      <div className="h-4 shrink-0" aria-hidden="true" />
    </div>
  );
}