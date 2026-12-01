import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import type { Pictogram } from '../../../../../../packages/shared/dist/pictograms';
import { filtrarPictogramas, listarPictogramas } from '../../../lib/api/pictograms';
import type { TareaAgenda } from './VistaAgenda';
import { eliminarTarea } from '../../../lib/api/tasks';
import {
  aFechaIso,
  leerEstadoAgenda,
  rutaAgenda,
  validarTarea,
  type RecurrenciaTarea,
  type SubtareaDraft,
} from './estadoAgenda';

type RecurrenciaTipo = RecurrenciaTarea;

export type { SubtareaDraft } from './estadoAgenda';

const COLORES_SUBTAREA = [
  'bg-[#6D9DC5] border-[#4A779D]', // Azul
  'bg-[#95C2B2] border-[#6A9988]', // Verde agua
  'bg-[#F2B08A] border-[#C9855E]', // Salmón
];

const SUBTAREAS_POR_PAGINA = 5;

function obtenerFechaHoyIso(): string {
  const hoy = new Date();
  const y = hoy.getFullYear();
  const m = String(hoy.getMonth() + 1).padStart(2, '0');
  const d = String(hoy.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parsearDatosInicialesTarea(
  tarea: TareaAgenda | undefined,
  fechaInicial?: string,
): {
  titulo: string;
  recurrencia: RecurrenciaTipo;
  fecha: string;
  horaInicio: string;
  horaFin: string;
} {
  const fechaPorDefecto = fechaInicial || obtenerFechaHoyIso();
  if (!tarea) {
    return {
      titulo: '',
      recurrencia: 'puntual',
      fecha: fechaPorDefecto,
      horaInicio: '09:00',
      horaFin: '10:00',
    };
  }

  let recurrencia: RecurrenciaTipo = tarea?.recurrencia ?? 'puntual';
  let fecha = tarea?.fechaIso || fechaPorDefecto;
  let horaInicio = '09:00';
  let horaFin = '10:00';

  const partes = tarea.diaTiempo.split('·').map((p) => p.trim());
  const parteFechaORec = partes[0] ?? '';
  const parteHoras = partes[1] ?? partes[0] ?? '';

  if (/cada d[ií]a/i.test(parteFechaORec)) {
    recurrencia = 'diaria';
  } else if (/cada semana/i.test(parteFechaORec)) {
    recurrencia = 'semanal';
  } else if (/cada mes/i.test(parteFechaORec)) {
    recurrencia = 'mensual';
  } else if (/^\d{4}-\d{2}-\d{2}$/.test(parteFechaORec)) {
    fecha = parteFechaORec;
  }

  const horasMatch = parteHoras.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
  if (horasMatch) {
    horaInicio = horasMatch[1].padStart(5, '0');
    horaFin = horasMatch[2].padStart(5, '0');
  } else {
    const horaSimpleMatch = parteHoras.match(/(\d{1,2}:\d{2})/);
    if (horaSimpleMatch) {
      horaInicio = horaSimpleMatch[1].padStart(5, '0');
      const [h, m] = horaInicio.split(':').map(Number);
      horaFin = `${String((h + 1) % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
  }

  return {
    titulo: tarea.titulo,
    recurrencia,
    fecha,
    horaInicio,
    horaFin,
  };
}

function PictogramaThumb({ pic, size = 'sm' }: { pic?: Pictogram; size?: 'sm' | 'md' }) {
  if (!pic) return null;
  const dims = size === 'md' ? 'w-12 h-12' : 'w-10 h-10';
  if (pic.imageUrl) {
    return (
      <img
        src={pic.imageUrl}
        alt={pic.name}
        className={`${dims} rounded-xl object-contain bg-white border-2 border-gray-800 p-0.5 shrink-0`}
      />
    );
  }
  return (
    <span
      title={pic.name}
      className={`${dims} rounded-xl bg-white border-2 border-gray-800 flex items-center justify-center text-xs font-extrabold text-gray-900 px-1 truncate shrink-0`}
    >
      {pic.name}
    </span>
  );
}

interface ModificarTareaPageProps {
  sesion: SessionResponse;
}

export default function ModificarTareaPage({ sesion }: ModificarTareaPageProps) {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);
  const soloLectura = Boolean(state.soloLectura);

  const tareaOriginal = state.tareaExistente;
  const iniciales = useMemo(
    () => parsearDatosInicialesTarea(tareaOriginal, state?.fechaInicial),
    [tareaOriginal, state?.fechaInicial],
  );

  const [pantalla, setPantalla] = useState<'tarea' | 'subtarea'>('tarea');
  const [subtareaEditandoId, setSubtareaEditandoId] = useState<string | null>(null);

  const [catalogoPictogramas, setCatalogoPictogramas] = useState<Pictogram[]>([]);

  useEffect(() => {
    let cancelada = false;
    listarPictogramas()
      .then(async (res) => {
        if (cancelada || !res.ok) return;
        const data: unknown = await res.json();
        if (!cancelada && Array.isArray(data)) {
          setCatalogoPictogramas(data as Pictogram[]);
        }
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, []);

  const pictogramasPorId = useMemo(() => {
    const mapa: Record<string, Pictogram> = {};
    for (const p of catalogoPictogramas) {
      mapa[p.id] = p;
    }
    return mapa;
  }, [catalogoPictogramas]);

  const [titulo, setTitulo] = useState(iniciales.titulo);
  const [pictogramaTareaId, setPictogramaTareaId] = useState<string | null>(
    tareaOriginal?.pictogramaId ?? null,
  );
  const [busquedaPictogramaTarea, setBusquedaPictogramaTarea] = useState('');
  const [desplegableTareaAbierto, setDesplegableTareaAbierto] = useState(false);

  useEffect(() => {
    if (pictogramaTareaId && pictogramasPorId[pictogramaTareaId] && !busquedaPictogramaTarea) {
      setBusquedaPictogramaTarea(pictogramasPorId[pictogramaTareaId].name);
    }
  }, [pictogramaTareaId, pictogramasPorId, busquedaPictogramaTarea]);

  const [recurrencia, setRecurrencia] = useState<RecurrenciaTipo>(iniciales.recurrencia);
  const [fecha, setFecha] = useState<string>(iniciales.fecha);
  const [horaInicio, setHoraInicio] = useState(iniciales.horaInicio);
  const [horaFin, setHoraFin] = useState(iniciales.horaFin);
  const [descripcion, setDescripcion] = useState(tareaOriginal?.descripcion ?? '');

  const [subtareas, setSubtareas] = useState<SubtareaDraft[]>(state.subtareasExistentes ?? []);
  const [paginaSubtareas, setPaginaSubtareas] = useState(0);

  const [tituloSubtarea, setTituloSubtarea] = useState('');
  const [descripcionSubtarea, setDescripcionSubtarea] = useState('');
  const [pictogramaSubtareaId, setPictogramaSubtareaId] = useState<string | null>(null);
  const [busquedaPictogramaSubtarea, setBusquedaPictogramaSubtarea] = useState('');
  const [desplegableSubtareaAbierto, setDesplegableSubtareaAbierto] = useState(false);

  const [errorForm, setErrorForm] = useState<string | null>(null);

  const resultadosTarea = useMemo(
    () => filtrarPictogramas(catalogoPictogramas, busquedaPictogramaTarea),
    [catalogoPictogramas, busquedaPictogramaTarea],
  );

  const resultadosSubtarea = useMemo(
    () => filtrarPictogramas(catalogoPictogramas, busquedaPictogramaSubtarea),
    [catalogoPictogramas, busquedaPictogramaSubtarea],
  );

  const totalPaginasSubtareas = Math.max(1, Math.ceil(subtareas.length / SUBTAREAS_POR_PAGINA));
  const paginaSegura = Math.min(paginaSubtareas, totalPaginasSubtareas - 1);

  const filasFijasSubtareas = useMemo(() => {
    const inicio = paginaSegura * SUBTAREAS_POR_PAGINA;
    const visibles = subtareas.slice(inicio, inicio + SUBTAREAS_POR_PAGINA);
    return Array.from({ length: SUBTAREAS_POR_PAGINA }, (_, i) => {
      const item = visibles[i] ?? null;
      return item ? { subtarea: item, indiceGlobal: inicio + i } : null;
    });
  }, [subtareas, paginaSegura]);

  const alternarRecurrencia = (tipo: Exclude<RecurrenciaTipo, 'puntual'>) => {
    if (soloLectura) return;
    setRecurrencia((actual) => (actual === tipo ? 'puntual' : tipo));
  };

  const abrirPantallaCrearSubtarea = () => {
    if (soloLectura) return;
    setSubtareaEditandoId(null);
    setTituloSubtarea('');
    setDescripcionSubtarea('');
    setPictogramaSubtareaId(null);
    setBusquedaPictogramaSubtarea('');
    setDesplegableSubtareaAbierto(false);
    setErrorForm(null);
    setPantalla('subtarea');
  };

  const abrirPantallaVerSubtarea = (subtarea: SubtareaDraft) => {
    const picActual = subtarea.pictogramaId ? pictogramasPorId[subtarea.pictogramaId] : undefined;
    setSubtareaEditandoId(subtarea.id);
    setTituloSubtarea(subtarea.titulo);
    setDescripcionSubtarea(subtarea.descripcion ?? '');
    setPictogramaSubtareaId(subtarea.pictogramaId ?? null);
    setBusquedaPictogramaSubtarea(picActual?.name ?? '');
    setDesplegableSubtareaAbierto(false);
    setErrorForm(null);
    setPantalla('subtarea');
  };

  const guardarSubtarea = (e: FormEvent) => {
    e.preventDefault();
    if (soloLectura) {
      setPantalla('tarea');
      return;
    }
    const limpio = tituloSubtarea.trim();
    if (!limpio) {
      setErrorForm('Escribe el nombre de la subtarea.');
      return;
    }

    if (subtareaEditandoId) {
      setSubtareas((prev) =>
        prev.map((item) =>
          item.id === subtareaEditandoId
            ? {
                ...item,
                titulo: limpio,
                descripcion: descripcionSubtarea.trim() || undefined,
                pictogramaId: pictogramaSubtareaId ?? undefined,
              }
            : item,
        ),
      );
    } else {
      const creada: SubtareaDraft = {
        id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        titulo: limpio,
        descripcion: descripcionSubtarea.trim() || undefined,
        pictogramaId: pictogramaSubtareaId ?? undefined,
      };

      setSubtareas((prev) => {
        const siguiente = [...prev, creada];
        const nuevaUltimaPagina = Math.max(0, Math.ceil(siguiente.length / SUBTAREAS_POR_PAGINA) - 1);
        setPaginaSubtareas(nuevaUltimaPagina);
        return siguiente;
      });
    }

    setSubtareaEditandoId(null);
    setErrorForm(null);
    setPantalla('tarea');
  };

  const borrarSubtareaActual = () => {
    if (soloLectura || !subtareaEditandoId) return;

    setSubtareas((prev) => {
      const siguiente = prev.filter((item) => item.id !== subtareaEditandoId);
      const maxPagina = Math.max(0, Math.ceil(siguiente.length / SUBTAREAS_POR_PAGINA) - 1);
      setPaginaSubtareas((p) => Math.min(p, maxPagina));
      return siguiente;
    });

    setSubtareaEditandoId(null);
    setErrorForm(null);
    setPantalla('tarea');
  };

  const moverSubtareaArriba = (indice: number) => {
    if (soloLectura || indice <= 0) return;
    setSubtareas((prev) => {
      const copia = [...prev];
      const temp = copia[indice - 1];
      copia[indice - 1] = copia[indice];
      copia[indice] = temp;
      return copia;
    });
  };

  const moverSubtareaAbajo = (indice: number) => {
    if (soloLectura || indice >= subtareas.length - 1) return;
    setSubtareas((prev) => {
      const copia = [...prev];
      const temp = copia[indice + 1];
      copia[indice + 1] = copia[indice];
      copia[indice] = temp;
      return copia;
    });
  };

  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false);
  const [borrando, setBorrando] = useState(false);

  const confirmarBorrarTarea = async () => {
    if (soloLectura || !tareaOriginal || borrando) return;
    setBorrando(true);
    try {
      const response = await eliminarTarea(sesion.accessToken, tareaOriginal.id);
      if (!response.ok) {
        setErrorForm(
          response.status === 401 || response.status === 403
            ? 'No tienes permiso para borrar esta tarea.'
            : response.status === 503
              ? 'Servicio no disponible. Inténtalo de nuevo.'
              : 'No se pudo borrar la tarea.',
        );
        return;
      }
      navigate(rutaAgenda(estudianteId ?? ''), {
        replace: true,
        state: { nombreAlumno: state.nombreAlumno },
      });
    } catch {
      setErrorForm('No se pudo conectar con el servidor.');
    } finally {
      setBorrando(false);
    }
  };

  const guardarCambiosTarea = (e: FormEvent) => {
    e.preventDefault();
    if (soloLectura) {
      navigate(-1);
      return;
    }

    const tituloLimpio = titulo.trim();
    const errorValidacion = validarTarea(
      { titulo: tituloLimpio, fecha, horaInicio, horaFin },
      aFechaIso(new Date()),
    );
    if (errorValidacion) {
      setErrorForm(errorValidacion);
      return;
    }

    const etiquetaRecurrencia =
      recurrencia === 'diaria'
        ? 'Cada día'
        : recurrencia === 'semanal'
          ? 'Cada semana'
          : recurrencia === 'mensual'
            ? 'Cada mes'
            : fecha;

    const tareaModificada: TareaAgenda = {
      id: tareaOriginal?.id ?? `tarea-${Date.now()}`,
      titulo: tituloLimpio,
      diaTiempo: `${etiquetaRecurrencia} · ${horaInicio} - ${horaFin}`,
      fechaIso: fecha,
      descripcion: descripcion.trim() || undefined,
      pictogramaId: pictogramaTareaId ?? undefined,
      recurrencia,
    };

    navigate(rutaAgenda(estudianteId ?? ''), {
      state: {
        nombreAlumno: state.nombreAlumno,
        tareaGuardada: tareaModificada,
        subtareasGuardadas: subtareas,
      },
    });
  };

  const pictogramaTareaSeleccionado = pictogramaTareaId
    ? pictogramasPorId[pictogramaTareaId]
    : undefined;

  const pictogramaSubtareaSeleccionado = pictogramaSubtareaId
    ? pictogramasPorId[pictogramaSubtareaId]
    : undefined;

  if (pantalla === 'subtarea') {
    const esEdicionSub = subtareaEditandoId !== null;

    return (
      <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between px-6 py-4 select-none">
        <header className="flex items-center justify-between w-full shrink-0 h-24">
          <div className="flex items-center gap-5">
            <img
              src="/logo-app-sin-fondo.png"
              alt="AnticipaTuDía"
              className="w-20 h-20 object-contain shrink-0"
            />
            <h1 className="text-[42px] font-bold text-gray-900">
              {soloLectura
                ? 'Ver subtarea'
                : esEdicionSub
                  ? 'Detalle de subtarea'
                  : 'Nueva subtarea'}
            </h1>
          </div>
        </header>

        <form
          onSubmit={guardarSubtarea}
          className="flex-1 min-h-0 max-w-3xl w-full mx-auto flex flex-col justify-center gap-5 py-2"
        >
          <div>
            <label
              htmlFor="nombre-subtarea"
              className="block text-2xl font-bold text-gray-900 mb-2"
            >
              Nombre de la subtarea
            </label>
            <input
              id="nombre-subtarea"
              type="text"
              readOnly={soloLectura}
              disabled={soloLectura}
              autoFocus={!soloLectura}
              value={tituloSubtarea}
              onChange={(e) => {
                setTituloSubtarea(e.target.value);
                if (errorForm) setErrorForm(null);
              }}
              placeholder="Ej: Coger el cepillo de dientes"
              className="w-full rounded-2xl border-2 border-gray-800 bg-white px-4 py-3 text-2xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
            />
          </div>

          <div>
            <label
              htmlFor="descripcion-subtarea"
              className="block text-2xl font-bold text-gray-900 mb-2"
            >
              Descripción (opcional)
            </label>
            <textarea
              id="descripcion-subtarea"
              rows={2}
              readOnly={soloLectura}
              disabled={soloLectura}
              value={descripcionSubtarea}
              onChange={(e) => setDescripcionSubtarea(e.target.value)}
              placeholder="Pasos o ayuda visual para esta subtarea..."
              className="w-full rounded-2xl border-2 border-gray-800 bg-white px-4 py-2.5 text-xl text-gray-900 disabled:bg-gray-100 resize-none focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
            />
          </div>

          <div className="relative">
            <label
              htmlFor="buscar-pictograma-subtarea"
              className="block text-2xl font-bold text-gray-900 mb-2"
            >
              Pictograma
            </label>
            <div className="flex items-center gap-3">
              <PictogramaThumb pic={pictogramaSubtareaSeleccionado} size="md" />
              <div className="relative flex-1">
                <input
                  id="buscar-pictograma-subtarea"
                  type="text"
                  autoComplete="off"
                  readOnly={soloLectura}
                  disabled={soloLectura}
                  value={busquedaPictogramaSubtarea}
                  onFocus={() => {
                    if (!soloLectura) setDesplegableSubtareaAbierto(true);
                  }}
                  onChange={(e) => {
                    if (soloLectura) return;
                    setBusquedaPictogramaSubtarea(e.target.value);
                    setPictogramaSubtareaId(null);
                    setDesplegableSubtareaAbierto(true);
                  }}
                  placeholder={soloLectura ? 'Sin pictograma' : 'Escribe para buscar (ej: pan)...'}
                  className="w-full rounded-2xl border-2 border-gray-800 bg-white px-4 py-3 text-xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
                />
                {!soloLectura && pictogramaSubtareaId && (
                  <button
                    type="button"
                    onClick={() => {
                      setPictogramaSubtareaId(null);
                      setBusquedaPictogramaSubtarea('');
                      setDesplegableSubtareaAbierto(true);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 text-sm font-bold text-gray-800 cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>
            </div>

            {!soloLectura && desplegableSubtareaAbierto && (
              <div className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl border-2 border-gray-900 bg-white p-2 shadow-xl flex flex-col gap-1.5">
                {resultadosSubtarea.length === 0 ? (
                  <p className="px-3 py-2 text-lg text-gray-600">No hay pictogramas que coincidan.</p>
                ) : (
                  resultadosSubtarea.map((pic) => {
                    const seleccionada = pictogramaSubtareaId === pic.id;
                    return (
                      <button
                        key={pic.id}
                        type="button"
                        onClick={() => {
                          setPictogramaSubtareaId(pic.id);
                          setBusquedaPictogramaSubtarea(pic.name);
                          setDesplegableSubtareaAbierto(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left font-bold text-lg transition cursor-pointer ${
                          seleccionada
                            ? 'bg-[#1B365D] text-white'
                            : 'hover:bg-[#F7F4E9] text-gray-900'
                        }`}
                      >
                        <PictogramaThumb pic={pic} size="sm" />
                        <span className="truncate">{pic.name}</span>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {errorForm && (
            <p role="alert" className="text-xl font-bold text-red-700">
              {errorForm}
            </p>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <div>
              {!soloLectura && esEdicionSub && (
                <button
                  type="button"
                  onClick={borrarSubtareaActual}
                  className="px-6 py-3 rounded-2xl border-2 border-red-700 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold shadow-sm transition cursor-pointer"
                >
                  Borrar
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSubtareaEditandoId(null);
                  setErrorForm(null);
                  setPantalla('tarea');
                }}
                className="px-6 py-3 rounded-2xl border-2 border-[#1B365D] bg-white hover:bg-[#F7F4E9] text-[#1B365D] text-2xl font-bold transition cursor-pointer"
              >
                {soloLectura ? 'Volver' : 'Cancelar'}
              </button>

              {!soloLectura && (
                <button
                  type="submit"
                  className="px-7 py-3 rounded-2xl border-2 border-[#1B365D] bg-[#1B365D] hover:bg-[#132744] text-white text-2xl font-bold shadow-sm transition cursor-pointer"
                >
                  {esEdicionSub ? 'Guardar cambios' : 'Añadir subtarea'}
                </button>
              )}
            </div>
          </div>
        </form>

        <div className="h-6 shrink-0" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="min-h-screen h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between px-6 py-3 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-20">
        <div className="flex items-center gap-5">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-16 h-16 object-contain shrink-0"
          />
          <h1 className="text-[40px] font-bold text-gray-900">
            {soloLectura ? 'Ver tarea' : 'Modificar tarea'}
          </h1>
        </div>
      </header>

      <form
        id="form-modificar-tarea"
        onSubmit={guardarCambiosTarea}
        className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl w-full mx-auto py-1"
      >
        <section
          aria-label="Datos de la tarea"
          className="min-h-0 flex flex-col justify-between gap-2.5 pr-1"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="titulo-tarea"
                className="block text-xl font-bold text-gray-900 mb-1"
              >
                Nombre de la tarea
              </label>
              <input
                id="titulo-tarea"
                type="text"
                maxLength={120}
                readOnly={soloLectura}
                disabled={soloLectura}
                value={titulo}
                onChange={(e) => {
                  setTitulo(e.target.value);
                  if (errorForm) setErrorForm(null);
                }}
                placeholder="Ej: Preparar mochila"
                className="w-full rounded-xl border-2 border-gray-800 bg-white px-3.5 py-2 text-xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
              />
            </div>

            <div className="relative">
              <label
                htmlFor="buscar-pictograma-tarea"
                className="block text-xl font-bold text-gray-900 mb-1"
              >
                Pictograma
              </label>
              <div className="flex items-center gap-2">
                <PictogramaThumb pic={pictogramaTareaSeleccionado} size="sm" />
                <div className="relative flex-1">
                  <input
                    id="buscar-pictograma-tarea"
                    type="text"
                    autoComplete="off"
                    readOnly={soloLectura}
                    disabled={soloLectura}
                    value={busquedaPictogramaTarea}
                    onFocus={() => {
                      if (!soloLectura) setDesplegableTareaAbierto(true);
                    }}
                    onChange={(e) => {
                      if (soloLectura) return;
                      setBusquedaPictogramaTarea(e.target.value);
                      setPictogramaTareaId(null);
                      setDesplegableTareaAbierto(true);
                    }}
                    placeholder={soloLectura ? 'Sin pictograma' : 'Buscar pictograma...'}
                    className="w-full rounded-xl border-2 border-gray-800 bg-white px-3 py-2 text-lg font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
                  />
                  {!soloLectura && pictogramaTareaId && (
                    <button
                      type="button"
                      onClick={() => {
                        setPictogramaTareaId(null);
                        setBusquedaPictogramaTarea('');
                        setDesplegableTareaAbierto(true);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-gray-200 hover:bg-gray-300 text-xs font-bold text-gray-800 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>

              {!soloLectura && desplegableTareaAbierto && (
                <div className="absolute z-30 mt-1.5 w-full max-h-52 overflow-y-auto rounded-2xl border-2 border-gray-900 bg-white p-2 shadow-xl flex flex-col gap-1">
                  {resultadosTarea.length === 0 ? (
                    <p className="px-3 py-1.5 text-base text-gray-600">Sin coincidencias.</p>
                  ) : (
                    resultadosTarea.map((pic) => (
                      <button
                        key={pic.id}
                        type="button"
                        onClick={() => {
                          setPictogramaTareaId(pic.id);
                          setBusquedaPictogramaTarea(pic.name);
                          setDesplegableTareaAbierto(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-left font-bold text-base transition cursor-pointer ${
                          pictogramaTareaId === pic.id
                            ? 'bg-[#1B365D] text-white'
                            : 'hover:bg-[#F7F4E9] text-gray-900'
                        }`}
                      >
                        <PictogramaThumb pic={pic} size="sm" />
                        <span className="truncate">{pic.name}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-7">
              <span className="block text-xl font-bold text-gray-900 mb-1">Recurrencia</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'diaria', etiqueta: 'Cada día' },
                    { id: 'semanal', etiqueta: 'Cada semana' },
                    { id: 'mensual', etiqueta: 'Cada mes' },
                  ] as const
                ).map((item) => {
                  const activa = recurrencia === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={soloLectura}
                      onClick={() => alternarRecurrencia(item.id)}
                      className={`h-12 px-2 rounded-xl border-2 font-bold text-base leading-tight flex items-center justify-center text-center transition ${
                        activa
                          ? 'bg-[#1B365D] text-white border-[#1B365D]'
                          : 'bg-white text-gray-900 border-gray-700 hover:bg-gray-100'
                      } ${soloLectura ? 'opacity-70 cursor-default' : 'cursor-pointer'}`}
                    >
                      {item.etiqueta}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-5">
              <label
                htmlFor="fecha-tarea"
                className="block text-xl font-bold text-gray-900 mb-1"
              >
                Fecha
              </label>
              <input
                id="fecha-tarea"
                type="date"
                readOnly={soloLectura}
                disabled={soloLectura}
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="w-full h-12 rounded-xl border-2 border-gray-800 bg-white px-3 text-lg font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="hora-inicio"
                className="block text-xl font-bold text-gray-900 mb-1"
              >
                Hora inicio
              </label>
              <input
                id="hora-inicio"
                type="time"
                readOnly={soloLectura}
                disabled={soloLectura}
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                className="w-full rounded-xl border-2 border-gray-800 bg-white px-3.5 py-2 text-xl font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
              />
            </div>

            <div>
              <label
                htmlFor="hora-fin"
                className="block text-xl font-bold text-gray-900 mb-1"
              >
                Hora fin
              </label>
              <input
                id="hora-fin"
                type="time"
                readOnly={soloLectura}
                disabled={soloLectura}
                value={horaFin}
                onChange={(e) => setHoraFin(e.target.value)}
                className="w-full rounded-xl border-2 border-gray-800 bg-white px-3.5 py-2 text-xl font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            <label
              htmlFor="descripcion-tarea"
              className="block text-xl font-bold text-gray-900 mb-1"
            >
              Descripción (opcional)
            </label>
            <textarea
              id="descripcion-tarea"
              maxLength={500}
              readOnly={soloLectura}
              disabled={soloLectura}
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Añade detalles o apoyos si hace falta..."
              className="flex-1 min-h-[68px] w-full rounded-xl border-2 border-gray-800 bg-white px-3.5 py-2 text-lg text-gray-900 disabled:bg-gray-100 resize-none focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
            />
          </div>

          {errorForm && (
            <p role="alert" className="text-lg font-bold text-red-700">
              {errorForm}
            </p>
          )}
        </section>

        <section
          aria-label="Subtareas"
          className="min-h-0 flex flex-col justify-between gap-2.5 pl-1"
        >
          <div className="w-full flex items-center justify-between shrink-0">
            <h2 className="text-[28px] font-bold text-gray-900">Subtareas</h2>
            {!soloLectura && (
              <button
                type="button"
                onClick={abrirPantallaCrearSubtarea}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1B365D] hover:bg-[#132744] text-white font-bold text-lg shadow-sm transition cursor-pointer"
              >
                <span className="text-2xl leading-none font-black">+</span>
                <span>Añadir subtarea</span>
              </button>
            )}
          </div>

          <div className="w-full flex-1 min-h-0 flex flex-col justify-between gap-2">
            {subtareas.length === 0 ? (
              <div className="h-full bg-white/80 border-2 border-dashed border-gray-300 rounded-2xl p-6 flex items-center justify-center text-center">
                <p className="text-2xl font-medium text-gray-600">
                  {soloLectura
                    ? 'Esta tarea no tiene subtareas.'
                    : 'Aún no hay subtareas. Pulsa «+ Añadir subtarea» arriba.'}
                </p>
              </div>
            ) : (
              filasFijasSubtareas.map((fila, idx) => {
                if (!fila) {
                  return (
                    <div
                      key={`hueco-sub-${idx}`}
                      aria-hidden="true"
                      className="flex-1 min-h-0 px-5 py-2 rounded-2xl border-2 invisible pointer-events-none"
                    />
                  );
                }

                const { subtarea, indiceGlobal } = fila;
                const colorClase = COLORES_SUBTAREA[indiceGlobal % COLORES_SUBTAREA.length];
                const puedeSubir = !soloLectura && indiceGlobal > 0;
                const puedeBajar = !soloLectura && indiceGlobal < subtareas.length - 1;
                const picSub = subtarea.pictogramaId
                  ? pictogramasPorId[subtarea.pictogramaId]
                  : undefined;

                return (
                  <div
                    key={subtarea.id}
                    className={`flex-1 min-h-0 flex items-center justify-between gap-3 px-5 py-2 rounded-2xl border-2 shadow-xs ${colorClase}`}
                  >
                    <div className="min-w-0 flex-1 flex items-center gap-3">
                      <PictogramaThumb pic={picSub} size="sm" />
                      <p className="min-w-0 flex-1 text-2xl font-bold text-gray-900 truncate">
                        {indiceGlobal + 1} {subtarea.titulo}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {puedeSubir && (
                        <button
                          type="button"
                          onClick={() => moverSubtareaArriba(indiceGlobal)}
                          aria-label={`Subir ${indiceGlobal + 1} ${subtarea.titulo}`}
                          className="w-12 h-10 rounded-xl border-2 border-gray-900 bg-white/95 hover:bg-white flex items-center justify-center font-extrabold text-2xl text-gray-900 shadow-2xs transition cursor-pointer"
                        >
                          ↑
                        </button>
                      )}
                      {puedeBajar && (
                        <button
                          type="button"
                          onClick={() => moverSubtareaAbajo(indiceGlobal)}
                          aria-label={`Bajar ${indiceGlobal + 1} ${subtarea.titulo}`}
                          className="w-12 h-10 rounded-xl border-2 border-gray-900 bg-white/95 hover:bg-white flex items-center justify-center font-extrabold text-2xl text-gray-900 shadow-2xs transition cursor-pointer"
                        >
                          ↓
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => abrirPantallaVerSubtarea(subtarea)}
                        aria-label={`Ver ${indiceGlobal + 1} ${subtarea.titulo}`}
                        className="h-10 px-3.5 rounded-xl border-2 border-gray-900 bg-white/95 hover:bg-white flex items-center gap-1.5 font-bold text-lg text-gray-900 shadow-2xs transition cursor-pointer"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="w-5 h-5 shrink-0"
                          aria-hidden="true"
                        >
                          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
                        <span>Ver</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="h-10 shrink-0 flex items-center justify-center">
            {totalPaginasSubtareas > 1 && (
              <div className="flex items-center gap-6">
                <div className="w-40 flex justify-end">
                  {paginaSegura > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaginaSubtareas((p) => Math.max(0, p - 1))}
                      className="px-4 py-1.5 rounded-xl bg-white border-2 border-gray-800 font-bold text-lg hover:bg-gray-100 cursor-pointer"
                    >
                      ← Anteriores
                    </button>
                  )}
                </div>

                <span className="text-lg font-semibold text-gray-700 whitespace-nowrap">
                  Página {paginaSegura + 1} de {totalPaginasSubtareas}
                </span>

                <div className="w-40 flex justify-start">
                  {paginaSegura < totalPaginasSubtareas - 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPaginaSubtareas((p) => Math.min(totalPaginasSubtareas - 1, p + 1))
                      }
                      className="px-4 py-1.5 rounded-xl bg-white border-2 border-gray-800 font-bold text-lg hover:bg-gray-100 cursor-pointer"
                    >
                      Siguientes →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      </form>

      <footer className="flex items-center justify-between shrink-0 min-h-[68px] pt-2 pb-1 z-10">
        <div className="flex items-center gap-4 shrink-0">
          {!soloLectura &&
            (confirmandoBorrado ? (
              <div
                role="alertdialog"
                aria-label="Confirmar borrado de la tarea"
                className="flex items-center gap-3"
              >
                <span className="text-xl font-bold text-red-800">
                  ¿Borrar esta tarea? No se puede deshacer.
                </span>
                <button
                  type="button"
                  autoFocus
                  disabled={borrando}
                  onClick={confirmarBorrarTarea}
                  className="px-5 py-3 rounded-2xl border-2 border-red-800 bg-red-600 hover:bg-red-700 text-white text-xl font-bold shadow-sm transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {borrando ? 'Borrando…' : 'Confirmar borrado'}
                </button>
                <button
                  type="button"
                  disabled={borrando}
                  onClick={() => setConfirmandoBorrado(false)}
                  aria-label="Cancelar borrado"
                  className="px-5 py-3 rounded-2xl border-2 border-gray-800 bg-white text-gray-900 text-xl font-bold transition cursor-pointer disabled:opacity-50 shrink-0"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmandoBorrado(true)}
                className="px-6 py-3 rounded-2xl border-2 border-red-800 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold shadow-sm transition cursor-pointer shrink-0"
              >
                Borrar
              </button>
            ))}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-6 py-3 rounded-2xl border-2 border-[#1B365D] bg-white hover:bg-[#F7F4E9] text-[#1B365D] text-2xl font-bold transition cursor-pointer shrink-0"
          >
            {soloLectura ? 'Volver' : 'Cancelar'}
          </button>

          {!soloLectura && (
            <button
              type="submit"
              form="form-modificar-tarea"
              className="px-7 py-3 rounded-2xl border-2 border-[#1B365D] bg-[#1B365D] hover:bg-[#132744] text-white text-2xl font-bold shadow-md transition cursor-pointer shrink-0"
            >
              Guardar cambios
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}