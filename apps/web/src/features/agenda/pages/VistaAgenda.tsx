import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { Pictogram } from '@agenda/shared';
import { listarPictogramas } from '../../../lib/api/pictograms';
import { ComenzarTareaView } from './ComenzarTareaView';
import { ConfirmarCancelarTareaView } from './ConfirmarCancelarTareaView';
import { TareaEnCursoView, type EstadoEjecucionTarea } from './TareaEnCursoView';
import BotonCerrarSesion from '../../auth/components/BotonCerrarSesion';
import { leerSesion } from '../../auth/session';
import { PantallaFelicitacion } from './PantallaFelicitacion';
import { obtenerMensajeFelicitacionAgenda, type FelicitacionAgenda } from './mensajesFelicitacionTarea';

export type { TareaAgenda } from './estadoAgenda';
import type { TareaAgenda } from './estadoAgenda';
import {
  aFechaIso,
  filtrarTareasPorPeriodo,
  leerEstadoAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
} from './estadoAgenda';

interface PictogramaItem {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  sortOrder?: number;
}

interface VistaAgendaProps {
  nombreAlumno?: string;
  tareas: TareaAgenda[];
  onVolver: () => void;
  /** El alumno confirma que empieza la tarea (botón «Empezar», HU-18). */
  onIniciarTarea: (tareaId: string) => void;
  /** El alumno avanza al paso siguiente: el actual queda hecho (HU-19). */
  onCompletarPaso?: (tareaId: string, subtareaId: string) => void;
  /** El alumno termina la tarea (HU-19). Devuelve false si no se ha podido guardar. */
  onCompletarTarea?: (tareaId: string) => Promise<boolean>;
  /** Aviso de error de la última acción (iniciar o terminar). */
  aviso?: string;
  onVerDetalleTarea?: (tarea: TareaAgenda) => void;
  onEditarTarea?: (tarea: TareaAgenda) => void;
  onAnadirTarea?: () => void;
  onCambiarPeriodo?: (periodo: 'hoy' | 'semana' | 'mes') => void;
  onSeleccionarDia?: (valor: string | number) => void;
}

const COLORES_TARJETA = [
  'bg-[#6D9DC5] border-[#4A779D]', // Azul
  'bg-[#95C2B2] border-[#6A9988]', // Verde agua
  'bg-[#F2B08A] border-[#C9855E]', // Salmón
];

const DIAS_SEMANA_CONFIG = [
  { label: 'Lunes', shortLabel: 'Lun', dayIndex: 1 },
  { label: 'Martes', shortLabel: 'Mar', dayIndex: 2 },
  { label: 'Miércoles', shortLabel: 'Mié', dayIndex: 3 },
  { label: 'Jueves', shortLabel: 'Jue', dayIndex: 4 },
  { label: 'Viernes', shortLabel: 'Vie', dayIndex: 5 },
  { label: 'Sábado', shortLabel: 'Sáb', dayIndex: 6 },
  { label: 'Domingo', shortLabel: 'Dom', dayIndex: 0 },
] as const;

const NOMBRES_DIA_CAPITALIZADOS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

const TAREAS_POR_PAGINA = 3;

function esMismaFechaCalendario(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function obtenerFechaDeDiaSemanaActual(dayIndex: number): Date {
  const hoy = new Date();
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const diaActualSemana = base.getDay();
  const offsetLunesActual = diaActualSemana === 0 ? -6 : 1 - diaActualSemana;
  const lunesActual = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + offsetLunesActual,
  );
  const offsetDiaElegido = dayIndex === 0 ? 6 : dayIndex - 1;
  return new Date(
    lunesActual.getFullYear(),
    lunesActual.getMonth(),
    lunesActual.getDate() + offsetDiaElegido,
  );
}

function obtenerFechaDeDiaMesActual(diaMes: number): Date {
  const hoy = new Date();
  return new Date(hoy.getFullYear(), hoy.getMonth(), diaMes);
}

function formatearEtiquetaDia(fecha: Date, forzarHoy = false): string {
  const hoy = new Date();
  const baseHoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const manana = new Date(baseHoy.getFullYear(), baseHoy.getMonth(), baseHoy.getDate() + 1);

  const nombreDia = NOMBRES_DIA_CAPITALIZADOS[fecha.getDay()];
  const numeroDia = fecha.getDate();
  const baseDia = `${nombreDia} ${numeroDia}`;

  if (forzarHoy || esMismaFechaCalendario(fecha, baseHoy)) {
    return `Hoy - ${baseDia}`;
  }
  if (esMismaFechaCalendario(fecha, manana)) {
    return `Mañana - ${baseDia}`;
  }
  return baseDia;
}

function obtenerSemanasCalendarioMesActual(): (number | null)[][] {
  const ahora = new Date();
  const year = ahora.getFullYear();
  const month = ahora.getMonth();

  const primerDiaSemana = new Date(year, month, 1).getDay();
  const offsetInicio = primerDiaSemana === 0 ? 6 : primerDiaSemana - 1;
  const ultimoDia = new Date(year, month + 1, 0).getDate();

  const celdas: (number | null)[] = [
    ...Array.from({ length: offsetInicio }, () => null),
    ...Array.from({ length: ultimoDia }, (_, i) => i + 1),
  ];

  while (celdas.length % 7 !== 0) {
    celdas.push(null);
  }

  const semanas: (number | null)[][] = [];
  for (let i = 0; i < celdas.length; i += 7) {
    semanas.push(celdas.slice(i, i + 7));
  }
  return semanas;
}

function obtenerClaseBotonDia({
  esHoy,
  estaSeleccionado,
  tamano,
}: {
  esHoy: boolean;
  estaSeleccionado: boolean;
  tamano: 'semana' | 'mes';
}): string {
  const baseTamano =
    tamano === 'semana'
      ? 'px-6 py-4 rounded-2xl font-bold text-2xl whitespace-nowrap inline-flex items-center justify-center'
      : 'w-16 h-11 rounded-xl font-bold text-2xl flex items-center justify-center';

  if (estaSeleccionado && esHoy) {
    return `${baseTamano} bg-[#1B365D] text-white border-4 border-[#C69738] ring-2 ring-[#FBE7B4]`;
  }
  if (estaSeleccionado) {
    return `${baseTamano} bg-[#1B365D] text-white border-2 border-[#1B365D]`;
  }
  if (esHoy) {
    return `${baseTamano} bg-[#FBE7B4] text-gray-950 border-4 border-[#C69738] hover:bg-[#F5DC9B]`;
  }
  return `${baseTamano} bg-white text-gray-900 border-2 border-gray-500 hover:bg-gray-100`;
}

function PictogramaMiniatura({ pic }: { pic?: PictogramaItem }) {
  if (!pic) return null;
  if (pic.imageUrl) {
    return (
      <img
        src={pic.imageUrl}
        alt={pic.name}
        className="size-pic-miniatura rounded-xl object-contain bg-white border-2 border-gray-800 p-1.5 shrink-0"
      />
    );
  }
  return (
    <div
      title={pic.name}
      className="size-pic-miniatura rounded-xl bg-white border-2 border-gray-800 flex items-center justify-center text-base font-extrabold text-gray-900 px-1 text-center shrink-0"
    >
      {pic.name}
    </div>
  );
}

export function VistaAgenda({
  nombreAlumno,
  tareas,
  onIniciarTarea,
  onCompletarPaso,
  onCompletarTarea,
  aviso,
  onVerDetalleTarea,
  onEditarTarea,
  onAnadirTarea,
  onCambiarPeriodo,
  onSeleccionarDia,
}: VistaAgendaProps) {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);
  const rolSesion = leerSesion()?.user.role;
  const rutaSalir = rolSesion === 'tutor' ? '/tutor/alumnos' : '/mis-alumnos';

  // Por defecto al entrar está en 'hoy', pero no se muestra el botón de "Hoy"
  const [periodo, setPeriodo] = useState<'hoy' | 'semana' | 'mes'>('hoy');
  const [modoSelectorDias, setModoSelectorDias] = useState<boolean>(false);
  const [diaSemanaSeleccionado, setDiaSemanaSeleccionado] = useState<string | null>(null);
  const [diaMesSeleccionado, setDiaMesSeleccionado] = useState<number | null>(null);
  const [paginaActual, setPaginaActual] = useState(0);
  const [pictogramasPorId, setPictogramasPorId] = useState<Record<string, PictogramaItem>>({});

  // Estados del flujo de ejecución
  const [tareaParaComenzar, setTareaParaComenzar] = useState<TareaAgenda | null>(null);
  const [tareaEnCurso, setTareaEnCurso] = useState<TareaAgenda | null>(null);
  const [estadoEjecucion, setEstadoEjecucion] = useState<EstadoEjecucionTarea | undefined>(
    undefined,
  );
  const [tareaACancelar, setTareaACancelar] = useState<TareaAgenda | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [felicitacion, setFelicitacion] = useState<FelicitacionAgenda | null>(null);

  useEffect(() => {
    let cancelada = false;
    listarPictogramas()
      .then(async (res) => {
        if (cancelada || !res.ok) return;
        const data: unknown = await res.json();
        if (!cancelada && Array.isArray(data)) {
          const mapa: Record<string, PictogramaItem> = {};
          for (const item of data as PictogramaItem[]) {
            if (item?.id) mapa[item.id] = item;
          }
          setPictogramasPorId(mapa);
        }
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, []);

  // El día de hoy se fija al montar la vista (no en cada render).
  const [hoy] = useState(() => {
    const ahora = new Date();
    return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  });

  const semanasMes = useMemo(() => obtenerSemanasCalendarioMesActual(), []);

  const diaIsoSeleccionado =
    periodo === 'semana' && diaSemanaSeleccionado
      ? aFechaIso(
          obtenerFechaDeDiaSemanaActual(
            DIAS_SEMANA_CONFIG.find((d) => d.label === diaSemanaSeleccionado)?.dayIndex ?? 1,
          ),
        )
      : periodo === 'mes' && diaMesSeleccionado !== null
        ? aFechaIso(obtenerFechaDeDiaMesActual(diaMesSeleccionado))
        : null;

  const tareasFiltradas = filtrarTareasPorPeriodo(tareas, periodo, hoy, diaIsoSeleccionado);
  const totalPaginas = Math.max(1, Math.ceil(tareasFiltradas.length / TAREAS_POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas - 1);
  const inicio = paginaSegura * TAREAS_POR_PAGINA;
  const tareasVisibles = tareasFiltradas.slice(inicio, inicio + TAREAS_POR_PAGINA);
  const filasFijas = Array.from({ length: TAREAS_POR_PAGINA }, (_, i) => tareasVisibles[i] ?? null);

  const manejarCambioPeriodo = (nuevoPeriodo: 'semana' | 'mes') => {
    setPeriodo(nuevoPeriodo);
    setPaginaActual(0);
    if (nuevoPeriodo === 'semana') {
      setDiaSemanaSeleccionado(null);
      setModoSelectorDias(true);
    } else {
      setDiaMesSeleccionado(null);
      setModoSelectorDias(true);
    }
    onCambiarPeriodo?.(nuevoPeriodo);
  };

  const manejarElegirDiaSemana = (diaLabel: string) => {
    setDiaSemanaSeleccionado(diaLabel);
    setModoSelectorDias(false);
    setPaginaActual(0);
    onSeleccionarDia?.(diaLabel);
  };

  const manejarElegirDiaMes = (dia: number) => {
    setDiaMesSeleccionado(dia);
    setModoSelectorDias(false);
    setPaginaActual(0);
    onSeleccionarDia?.(dia);
  };

  const manejarVerTarea = (tarea: TareaAgenda) => {
    onVerDetalleTarea?.(tarea);
    navigate(rutaModificarTarea(estudianteId ?? ''), {
      state: {
        nombreAlumno: nombreAlumno ?? state.nombreAlumno,
        tareaExistente: tarea,
        subtareasExistentes: tarea.subtareas ?? [],
        soloLectura: true,
      },
    });
  };

  const manejarEditarTarea = (tarea: TareaAgenda) => {
    onEditarTarea?.(tarea);
    navigate(rutaModificarTarea(estudianteId ?? ''), {
      state: {
        nombreAlumno: nombreAlumno ?? state.nombreAlumno,
        tareaExistente: tarea,
        subtareasExistentes: tarea.subtareas ?? [],
      },
    });
  };

  const etiquetaDiaActual = useMemo(() => {
    if (periodo === 'hoy') {
      return formatearEtiquetaDia(hoy, true);
    }
    if (periodo === 'semana') {
      if (!diaSemanaSeleccionado) {
        return formatearEtiquetaDia(hoy, true);
      }
      const config = DIAS_SEMANA_CONFIG.find((d) => d.label === diaSemanaSeleccionado);
      const fechaSemana = obtenerFechaDeDiaSemanaActual(config?.dayIndex ?? 1);
      return formatearEtiquetaDia(fechaSemana);
    }
    if (diaMesSeleccionado === null) {
      return formatearEtiquetaDia(hoy, true);
    }
    const fechaMes = obtenerFechaDeDiaMesActual(diaMesSeleccionado);
    return formatearEtiquetaDia(fechaMes);
  }, [periodo, diaSemanaSeleccionado, diaMesSeleccionado, hoy]);

  const manejarAnadirTarea = () => {
    if (onAnadirTarea) {
      onAnadirTarea();
      return;
    }
    navigate(rutaNuevaTarea(estudianteId ?? ''), {
      state: {
        nombreAlumno: nombreAlumno ?? state?.nombreAlumno,
      },
    });
  };

  const limpiarFlujoEjecucion = () => {
    setTareaParaComenzar(null);
    setTareaEnCurso(null);
    setEstadoEjecucion(undefined);
    setTareaACancelar(null);
  };

  if (tareaACancelar) {
    const picCancelar = tareaACancelar.pictogramaId
      ? pictogramasPorId[tareaACancelar.pictogramaId]
      : undefined;

    return (
      <ConfirmarCancelarTareaView
        tarea={tareaACancelar}
        pictograma={picCancelar as Pictogram | undefined}
        onConfirmarCancelar={limpiarFlujoEjecucion}
        onVolver={() => {
          const volverATarea = tareaACancelar;
          setTareaACancelar(null);
          setTareaEnCurso(volverATarea);
        }}
      />
    );
  }

  if (tareaEnCurso) {
    return (
      <TareaEnCursoView
        // Otra tarea = otro componente: su estado arranca de estadoInicial.
        key={tareaEnCurso.id}
        tarea={tareaEnCurso}
        pictogramasPorId={pictogramasPorId as Record<string, Pictogram>}
        estadoInicial={estadoEjecucion}
        finalizando={finalizando}
        onCompletarPaso={(subtareaId) => onCompletarPaso?.(tareaEnCurso.id, subtareaId)}
        onFinalizarTarea={async () => {
          setFinalizando(true);
          const guardada = (await onCompletarTarea?.(tareaEnCurso.id)) ?? true;
          // Solo se felicita si se ha guardado; si no, la agenda muestra el aviso.
          const msg = guardada
            ? await obtenerMensajeFelicitacionAgenda('tarea_completada', tareaEnCurso.titulo)
            : null;
          setFinalizando(false);
          limpiarFlujoEjecucion();
          setFelicitacion(msg);
        }}
        onCancelar={(estadoActual) => {
          const aCancelar = tareaEnCurso;
          setEstadoEjecucion(estadoActual);
          setTareaEnCurso(null);
          setTareaACancelar(aCancelar);
        }}
      />
    );
  }

  if (tareaParaComenzar) {
    const picComenzar = tareaParaComenzar.pictogramaId
      ? pictogramasPorId[tareaParaComenzar.pictogramaId]
      : undefined;

    return (
      <ComenzarTareaView
        tarea={tareaParaComenzar}
        pictograma={
          picComenzar
            ? {
                id: picComenzar.id,
                name: picComenzar.name,
                description: picComenzar.description ?? '',
                imageUrl: picComenzar.imageUrl ?? null,
                sortOrder: picComenzar.sortOrder ?? 0,
              }
            : undefined
        }
        onEmpezar={() => {
          const actual = tareaParaComenzar;
          onIniciarTarea(actual.id);
          setEstadoEjecucion({ indiceSubtarea: 0, segundos: 0, pausada: false });
          setTareaParaComenzar(null);
          setTareaEnCurso(actual);
        }}
        onMasTarde={() => setTareaParaComenzar(null)}
      />
    );
  }

  // Al terminar una tarea se muestra la felicitación a pantalla completa
  if (felicitacion) {
    return (
      <PantallaFelicitacion
        titulo={felicitacion.titulo}
        descripcion={felicitacion.descripcion}
        icono={felicitacion.icono}
        iconoBoton={felicitacion.iconoBoton}
        pictogramaSrc={felicitacion.pictogramaSrc}
        pictogramaAlt={felicitacion.pictogramaAlt}
        textoBoton={felicitacion.textoBoton}
        onContinuar={() => setFelicitacion(null)}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between p-6 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-28">
        <div className="flex items-center gap-6">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-24 h-24 object-contain shrink-0"
          />
          <h1 className="text-5xl font-bold text-gray-900">Tareas</h1>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {rolSesion === 'student' ? (
            <BotonCerrarSesion />
          ) : (
            <button
              type="button"
              onClick={() => navigate(rutaSalir)}
              className="anillo-foco inline-flex items-center gap-3 rounded-xl border-[1.5px] border-azul-oscuro bg-transparent px-5 py-2.5 text-[clamp(14px,1vw,18px)] font-semibold text-azul-oscuro transition-colors hover:bg-azul-oscuro hover:text-white"
            >
              <svg
                className="size-[1.2em]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
              Salir
            </button>
          )}          
          <img
            src="/girl.png"
            alt="Avatar"
            className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-800 bg-white shrink-0 shadow-xs"
          />
        </div>
      </header>

      {aviso && (
        <p role="alert" className="shrink-0 rounded-xl border-2 border-red-400 bg-red-100 px-4 py-2 text-xl font-semibold text-red-700">
          {aviso}
        </p>
      )}

      <main className="flex-1 min-h-0 flex flex-col justify-between max-w-4xl w-full mx-auto py-2">
        <div className="w-full flex items-center justify-between gap-4 shrink-0 min-h-[60px] px-2 mb-2">
          <div className="min-w-0">
            {!modoSelectorDias && (
              <h2 className="text-3xl font-bold text-gray-900 truncate">{etiquetaDiaActual}</h2>
            )}
          </div>

          <div className="flex gap-2 shrink-0">
            {(['semana', 'mes'] as const).map((p) => {
              const estaActivo = periodo === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => manejarCambioPeriodo(p)}
                  className={`px-4 py-2 rounded-xl font-bold text-base transition cursor-pointer border-2 ${
                    estaActivo
                      ? 'bg-[#1B365D] text-white border-[#1B365D]'
                      : 'bg-white text-gray-800 border-gray-400 hover:bg-gray-100'
                  }`}
                >
                  {p === 'semana' ? 'Esta semana' : 'Este mes'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full flex-1 min-h-0 flex flex-col justify-between gap-4 my-1">
          {modoSelectorDias && periodo === 'semana' ? (
            <div className="h-full flex flex-col items-center justify-center gap-4 px-2">
              <div className="flex flex-wrap items-center justify-center gap-3.5 max-w-4xl">
                {DIAS_SEMANA_CONFIG.map((dia) => {
                  const fechaDia = obtenerFechaDeDiaSemanaActual(dia.dayIndex);
                  const esHoy = esMismaFechaCalendario(fechaDia, hoy);
                  const activo = diaSemanaSeleccionado === dia.label;
                  return (
                    <button
                      key={dia.label}
                      type="button"
                      onClick={() => manejarElegirDiaSemana(dia.label)}
                      className={`transition cursor-pointer shadow-sm ${obtenerClaseBotonDia({
                        esHoy,
                        estaSeleccionado: activo,
                        tamano: 'semana',
                      })}`}
                    >
                      {`${dia.label} ${fechaDia.getDate()}`}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : modoSelectorDias && periodo === 'mes' ? (
            <div className="h-full flex flex-col items-center justify-center gap-2.5 px-2">
              <div className="grid grid-cols-7 gap-3 w-full max-w-2xl mb-1">
                {DIAS_SEMANA_CONFIG.map((dia) => (
                  <div
                    key={dia.label}
                    className="text-center font-bold text-lg text-gray-800 select-none"
                  >
                    {dia.shortLabel}
                  </div>
                ))}
              </div>

              {semanasMes.map((semana, indiceSemana) => (
                <div
                  key={indiceSemana}
                  className="grid grid-cols-7 gap-3 w-full max-w-2xl justify-items-center"
                >
                  {semana.map((dia, indiceColumna) => {
                    if (!dia) {
                      return (
                        <div
                          key={`vacio-${indiceSemana}-${indiceColumna}`}
                          aria-hidden="true"
                          className="w-16 h-11 rounded-xl invisible pointer-events-none"
                        />
                      );
                    }

                    const fechaCelda = obtenerFechaDeDiaMesActual(dia);
                    const esHoy = esMismaFechaCalendario(fechaCelda, hoy);
                    const activo = diaMesSeleccionado === dia;

                    return (
                      <button
                        key={dia}
                        type="button"
                        onClick={() => manejarElegirDiaMes(dia)}
                        aria-label={`Día ${dia}`}
                        className={`transition cursor-pointer flex items-center justify-center shadow-sm ${obtenerClaseBotonDia({
                          esHoy,
                          estaSeleccionado: activo,
                          tamano: 'mes',
                        })}`}
                      >
                        {dia}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : tareasFiltradas.length === 0 ? (
            <div className="h-full bg-white/80 border-2 border-dashed border-gray-300 rounded-2xl p-8 flex items-center justify-center text-center">
              <p className="text-2xl font-medium text-gray-600">
                No hay tareas previstas para este intervalo.
              </p>
            </div>
          ) : (
            filasFijas.map((tarea, index) => {
              const colorClase = COLORES_TARJETA[index % COLORES_TARJETA.length];

              if (!tarea) {
                return (
                  <div
                    key={`hueco-${index}`}
                    aria-hidden="true"
                    className="flex-1 min-h-0 px-6 py-3 rounded-2xl border-2 invisible pointer-events-none"
                  />
                );
              }

              const picTarea = tarea.pictogramaId
                ? pictogramasPorId[tarea.pictogramaId]
                : undefined;

              return (
                <div
                  key={tarea.id}
                  className={`flex-1 min-h-0 flex items-center justify-between gap-3 px-6 py-3 rounded-2xl border-2 text-left shadow-sm transition ${colorClase}`}
                >
                  <div className="min-w-0 flex items-center gap-4 pr-2">
                    <PictogramaMiniatura pic={picTarea} />
                    <div className="min-w-0">
                      <p className="text-2xl font-bold text-gray-900 truncate">{tarea.titulo}</p>
                      <p className="text-lg font-medium text-gray-800 truncate">{tarea.diaTiempo}</p>
                      {tarea.descripcion && (
                        <p className="text-base text-gray-700 truncate">{tarea.descripcion}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      aria-label={`Ver tarea ${tarea.titulo}`}
                      onClick={() => manejarVerTarea(tarea)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-gray-900 bg-white/95 hover:bg-white active:scale-[0.98] text-gray-900 font-bold text-lg shadow-xs transition cursor-pointer focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
                    >
                      <span>Ver</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-pic-icono shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      aria-label={`Editar tarea ${tarea.titulo}`}
                      onClick={() => manejarEditarTarea(tarea)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl border-2 border-gray-900 bg-white/95 hover:bg-white active:scale-[0.98] text-gray-900 font-bold text-lg shadow-xs transition cursor-pointer focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
                    >
                      <span>Editar</span>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-pic-icono shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      aria-label={`Iniciar tarea ${tarea.titulo}`}
                      onClick={() => setTareaParaComenzar(tarea)}
                      className="w-28 py-2.5 px-3 rounded-2xl border-4 border-[#C69738] bg-[#FBE7B4] hover:bg-[#F5DC9B] active:scale-[0.98] text-gray-950 text-xl shadow-sm transition cursor-pointer flex flex-col items-center justify-center gap-1 shrink-0 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#1B365D]"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="w-8 h-8 shrink-0"
                        aria-hidden="true"
                      >
                        <path d="M7 5.5v13l11-6.5-11-6.5Z" />
                      </svg>
                      <span className="font-black leading-tight tracking-wide">Iniciar</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="h-14 shrink-0 flex items-center justify-center">
          {!modoSelectorDias && totalPaginas > 1 && (
            <div className="flex items-center gap-6">
              <div className="w-40 flex justify-end">
                {paginaSegura > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.max(0, p - 1))}
                    className="px-5 py-2 rounded-xl bg-white border-2 border-gray-800 font-bold text-lg hover:bg-gray-100 cursor-pointer"
                  >
                    ← Anteriores
                  </button>
                )}
              </div>

              <span className="text-lg font-semibold text-gray-700 whitespace-nowrap">
                Página {paginaSegura + 1} de {totalPaginas}
              </span>

              <div className="w-40 flex justify-start">
                {paginaSegura < totalPaginas - 1 && (
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas - 1, p + 1))}
                    className="px-5 py-2 rounded-xl bg-white border-2 border-gray-800 font-bold text-lg hover:bg-gray-100 cursor-pointer"
                  >
                    Siguientes →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <footer className="relative flex items-center justify-center shrink-0 h-16">
        <button
          type="button"
          onClick={manejarAnadirTarea}
          className="inline-flex items-center gap-3 px-8 py-3 rounded-2xl bg-[#1B365D] hover:bg-[#132744] active:scale-[0.98] text-white text-2xl font-extrabold border-2 border-[#C69738] ring-4 ring-[#FBE7B4] shadow-lg transition cursor-pointer"
        >
          <span className="inline-flex items-center justify-center size-pic-icono rounded-full bg-[#FBE7B4] text-[#1B365D] text-4xl font-black leading-none">
            +
          </span>
          <span>Añadir tarea</span>
        </button>
      </footer>
    </div>
  );
}