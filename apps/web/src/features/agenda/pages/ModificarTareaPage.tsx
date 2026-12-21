import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { SessionResponse, SubtaskMediaType, Pictogram } from '@agenda/shared';
import BotonPictograma from '../../../components/ui/BotonPictograma';
import { filtrarPictogramas, listarPictogramas } from '../../../lib/api/pictograms';
import type { TareaAgenda } from './VistaAgenda';
import {
  aFechaIso,
  leerEstadoAgenda,
  rutaAgenda,
  rutaBorrarTarea,
  validarTarea,
  type SubtareaDraft,
} from './estadoAgenda';
import { guardarTarea } from './guardarTarea';
import { CamposMultimediaPaso } from './CamposMultimediaPaso';
import { cerrarAlSalir, mantenerFocoEnBuscador } from '../../../components/ui/desplegable';
import { validarMultimedia } from './enlaceMultimedia';

export type { SubtareaDraft } from './estadoAgenda';

const COLORES_SUBTAREA = [
  'bg-tarjeta-1 border-tarjeta-1-borde',
  'bg-tarjeta-2 border-tarjeta-2-borde',
  'bg-tarjeta-3 border-tarjeta-3-borde',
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
  fecha: string;
  horaInicio: string;
  horaFin: string;
} {
  const fechaPorDefecto = fechaInicial || obtenerFechaHoyIso();
  if (!tarea) {
    return {
      titulo: '',
      fecha: fechaPorDefecto,
      horaInicio: '09:00',
      horaFin: '10:00',
    };
  }

  let fecha = tarea?.fechaIso || fechaPorDefecto;
  let horaInicio = '09:00';
  let horaFin = '10:00';

  const partes = tarea.diaTiempo.split('·').map((p) => p.trim());
  const parteFecha = partes[0] ?? '';
  const parteHoras = partes[1] ?? partes[0] ?? '';

  if (/^\d{4}-\d{2}-\d{2}$/.test(parteFecha)) {
    fecha = parteFecha;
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
    fecha,
    horaInicio,
    horaFin,
  };
}

function PictogramaThumb({ pic, size = 'sm' }: { pic?: Pictogram; size?: 'sm' | 'md' }) {
  if (!pic) return null;
  const dims = size === 'md' ? 'size-pic-lista-lg' : 'size-pic-lista';
  if (pic.imageUrl) {
    return (
      <img
        src={pic.imageUrl}
        alt={pic.name}
        className={`${dims} rounded-xl object-contain bg-white border-2 border-borde p-1 shrink-0`}
      />
    );
  }
  return (
    <span
      title={pic.name}
      className={`${dims} rounded-xl bg-white border-2 border-borde flex items-center justify-center text-sm font-extrabold text-gray-900 px-1 truncate shrink-0`}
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
  const tareaOriginal = state.tareaExistente;

  const puedeEditar = !tareaOriginal || tareaOriginal.createdBy === sesion.user.id;
  const [soloLectura, setSoloLectura] = useState(Boolean(state.soloLectura) || !puedeEditar);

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

  const textoBusquedaTarea =
    busquedaPictogramaTarea ||
    (pictogramaTareaId ? (pictogramasPorId[pictogramaTareaId]?.name ?? '') : '');

  const [fecha, setFecha] = useState<string>(iniciales.fecha);
  const [horaInicio, setHoraInicio] = useState(iniciales.horaInicio);
  const [horaFin, setHoraFin] = useState(iniciales.horaFin);
  const [descripcion, setDescripcion] = useState(tareaOriginal?.descripcion ?? '');

  const [subtareas, setSubtareas] = useState<SubtareaDraft[]>(state.subtareasExistentes ?? []);
  const [paginaSubtareas, setPaginaSubtareas] = useState(0);

  const [tituloSubtarea, setTituloSubtarea] = useState('');
  const [descripcionSubtarea, setDescripcionSubtarea] = useState('');
  const [multimediaUrlSubtarea, setMultimediaUrlSubtarea] = useState('');
  const [multimediaTipoSubtarea, setMultimediaTipoSubtarea] = useState<SubtaskMediaType | undefined>();
  const [pictogramaSubtareaId, setPictogramaSubtareaId] = useState<string | null>(null);
  const [busquedaPictogramaSubtarea, setBusquedaPictogramaSubtarea] = useState('');
  const [desplegableSubtareaAbierto, setDesplegableSubtareaAbierto] = useState(false);

  const [errorForm, setErrorForm] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const resultadosTarea = useMemo(
    () => filtrarPictogramas(catalogoPictogramas, textoBusquedaTarea),
    [catalogoPictogramas, textoBusquedaTarea],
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

  const abrirPantallaCrearSubtarea = () => {
    if (soloLectura) return;
    setSubtareaEditandoId(null);
    setTituloSubtarea('');
    setDescripcionSubtarea('');
    setMultimediaUrlSubtarea('');
    setMultimediaTipoSubtarea(undefined);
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
    setMultimediaUrlSubtarea(subtarea.multimediaUrl ?? '');
    setMultimediaTipoSubtarea(subtarea.multimediaTipo);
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
    const errorMultimedia = validarMultimedia(multimediaUrlSubtarea, multimediaTipoSubtarea);
    if (errorMultimedia) {
      setErrorForm(errorMultimedia);
      return;
    }
    const enlaceMultimedia = multimediaUrlSubtarea.trim();
    const multimedia = {
      multimediaUrl: enlaceMultimedia || undefined,
      multimediaTipo: enlaceMultimedia ? multimediaTipoSubtarea : undefined,
    };

    if (subtareaEditandoId) {
      setSubtareas((prev) =>
        prev.map((item) =>
          item.id === subtareaEditandoId
            ? {
                ...item,
                titulo: limpio,
                descripcion: descripcionSubtarea.trim() || undefined,
                pictogramaId: pictogramaSubtareaId ?? undefined,
                ...multimedia,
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
        ...multimedia,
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

  const irAConfirmarBorrado = () => {
    if (soloLectura || !tareaOriginal) return;
    navigate(rutaBorrarTarea(estudianteId ?? ''), {
      replace: true,
      state: {
        nombreAlumno: state.nombreAlumno,
        tareaExistente: tareaOriginal,
        subtareasExistentes: state.subtareasExistentes,
      },
    });
  };

  const guardarCambiosTarea = async (e: FormEvent) => {
    e.preventDefault();
    if (soloLectura) {
      navigate(-1);
      return;
    }
    if (guardando) return;

    const tituloLimpio = titulo.trim();
    const errorValidacion = validarTarea(
      { titulo: tituloLimpio, fecha, horaInicio, horaFin },
      aFechaIso(new Date()),
    );
    if (errorValidacion) {
      setErrorForm(errorValidacion);
      return;
    }

    setGuardando(true);
    const error = await guardarTarea(sesion, estudianteId ?? '', tareaOriginal, {
      titulo: tituloLimpio,
      descripcion,
      pictogramaId: pictogramaTareaId,
      fecha,
      horaInicio,
      horaFin,
      subtareas,
    });
    setGuardando(false);
    if (error) {
      setErrorForm(error);
      return;
    }

    navigate(rutaAgenda(estudianteId ?? ''), {
      state: { nombreAlumno: state.nombreAlumno },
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
      <div className="h-screen w-screen overflow-hidden bg-fondo flex flex-col justify-between px-6 py-4 select-none">
        <header className="flex items-center justify-between w-full shrink-0 h-24">
          <div className="flex items-center gap-5">
            <img
              src="/logo-app-sin-fondo.png"
              alt="AnticipaTuDía"
              className="w-20 h-20 object-contain shrink-0"
            />
            <h1 className="text-[length:calc(42px*var(--escala-texto))] font-bold text-gray-900">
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
              className="anillo-foco w-full rounded-2xl border-2 border-borde bg-white px-4 py-3 text-2xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
              maxLength={500}
              rows={2}
              readOnly={soloLectura}
              disabled={soloLectura}
              value={descripcionSubtarea}
              onChange={(e) => setDescripcionSubtarea(e.target.value)}
              placeholder="Pasos o ayuda visual para esta subtarea..."
              className="anillo-foco w-full rounded-2xl border-2 border-borde bg-white px-4 py-2.5 text-xl text-gray-900 disabled:bg-gray-100 resize-none focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
            />
          </div>

          <div className="relative" {...cerrarAlSalir(() => setDesplegableSubtareaAbierto(false))}>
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
                  onClick={() => {
                    if (!soloLectura) setDesplegableSubtareaAbierto(true);
                  }}
                  onChange={(e) => {
                    if (soloLectura) return;
                    setBusquedaPictogramaSubtarea(e.target.value);
                    setPictogramaSubtareaId(null);
                    setDesplegableSubtareaAbierto(true);
                  }}
                  placeholder={soloLectura ? 'Sin pictograma' : 'Escribe para buscar (ej: pan)...'}
                  className="anillo-foco w-full rounded-2xl border-2 border-borde bg-white px-4 py-3 text-xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
              <div {...mantenerFocoEnBuscador} className="absolute z-30 mt-1.5 w-full max-h-56 overflow-y-auto rounded-2xl border-2 border-borde bg-white p-2 shadow-xl flex flex-col gap-1.5">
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
                            ? 'bg-azul-oscuro text-white'
                            : 'hover:bg-fondo text-gray-900'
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

          <CamposMultimediaPaso
            url={multimediaUrlSubtarea}
            tipo={multimediaTipoSubtarea}
            onCambiarUrl={(url) => {
              setMultimediaUrlSubtarea(url);
              if (errorForm) setErrorForm(null);
            }}
            onCambiarTipo={setMultimediaTipoSubtarea}
            deshabilitado={soloLectura}
          />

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
                  className="anillo-foco px-6 py-3 rounded-2xl border-2 border-red-700 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold shadow-sm transition cursor-pointer"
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
                className="anillo-foco px-6 py-3 rounded-2xl border-2 border-azul-oscuro bg-white hover:bg-fondo text-azul-oscuro text-2xl font-bold transition cursor-pointer"
              >
                {soloLectura ? 'Volver' : 'Cancelar'}
              </button>

              {!soloLectura && (
                <button
                  type="submit"
                  className="anillo-foco px-7 py-3 rounded-2xl border-2 border-azul-oscuro bg-azul-oscuro hover:opacity-95 text-white text-2xl font-bold shadow-sm transition cursor-pointer"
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
    <div className="min-h-screen h-screen w-screen overflow-hidden bg-fondo flex flex-col justify-between px-6 py-3 select-none">
      <header className="flex items-center justify-between w-full shrink-0 min-h-20">
        <div className="flex items-center gap-5">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-16 h-16 object-contain shrink-0"
          />
          <h1 className="text-[length:calc(40px*var(--escala-texto))] font-bold text-gray-900">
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
                className="anillo-foco w-full rounded-xl border-2 border-borde bg-white px-3.5 py-2 text-xl text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
              />
            </div>

            <div className="relative" {...cerrarAlSalir(() => setDesplegableTareaAbierto(false))}>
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
                    value={textoBusquedaTarea}
                    onFocus={() => {
                      if (!soloLectura) setDesplegableTareaAbierto(true);
                    }}
                    onClick={() => {
                      if (!soloLectura) setDesplegableTareaAbierto(true);
                    }}
                    onChange={(e) => {
                      if (soloLectura) return;
                      setBusquedaPictogramaTarea(e.target.value);
                      setPictogramaTareaId(null);
                      setDesplegableTareaAbierto(true);
                    }}
                    placeholder={soloLectura ? 'Sin pictograma' : 'Buscar pictograma...'}
                    className="anillo-foco w-full rounded-xl border-2 border-borde bg-white px-3 py-2 text-lg font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
                <div {...mantenerFocoEnBuscador} className="absolute z-30 mt-1.5 w-full max-h-52 overflow-y-auto rounded-2xl border-2 border-borde bg-white p-2 shadow-xl flex flex-col gap-1">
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
                            ? 'bg-azul-oscuro text-white'
                            : 'hover:bg-fondo text-gray-900'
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

          <div>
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
              className="anillo-foco w-full min-h-12 rounded-xl border-2 border-borde bg-white px-3 text-lg font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
            />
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
                className="anillo-foco w-full rounded-xl border-2 border-borde bg-white px-3.5 py-2 text-xl font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
                className="anillo-foco w-full rounded-xl border-2 border-borde bg-white px-3.5 py-2 text-xl font-bold text-gray-900 disabled:bg-gray-100 focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
              className="anillo-foco flex-1 min-h-[68px] w-full rounded-xl border-2 border-borde bg-white px-3.5 py-2 text-lg text-gray-900 disabled:bg-gray-100 resize-none focus:outline-none focus:ring-4 focus:ring-amarillo-pastel"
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
            <h2 className="text-[length:calc(28px*var(--escala-texto))] font-bold text-gray-900">Subtareas</h2>
            {!soloLectura && (
              <button
                type="button"
                onClick={abrirPantallaCrearSubtarea}
                className="anillo-foco inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-azul-oscuro hover:opacity-95 text-white font-bold text-lg shadow-sm transition cursor-pointer"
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
                          className="anillo-foco w-12 min-h-10 rounded-xl border-2 border-borde bg-white/95 hover:bg-white flex items-center justify-center font-extrabold text-2xl text-gray-900 shadow-2xs transition cursor-pointer"
                        >
                          ↑
                        </button>
                      )}
                      {puedeBajar && (
                        <button
                          type="button"
                          onClick={() => moverSubtareaAbajo(indiceGlobal)}
                          aria-label={`Bajar ${indiceGlobal + 1} ${subtarea.titulo}`}
                          className="anillo-foco w-12 min-h-10 rounded-xl border-2 border-borde bg-white/95 hover:bg-white flex items-center justify-center font-extrabold text-2xl text-gray-900 shadow-2xs transition cursor-pointer"
                        >
                          ↓
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => abrirPantallaVerSubtarea(subtarea)}
                        aria-label={`Ver ${indiceGlobal + 1} ${subtarea.titulo}`}
                        className="anillo-foco min-h-12 px-3.5 rounded-xl border-2 border-borde bg-white/95 hover:bg-white flex items-center gap-1.5 font-bold text-lg text-gray-900 shadow-2xs transition cursor-pointer"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="size-pic-icono shrink-0"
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

          <div className="min-h-10 shrink-0 flex items-center justify-center">
            {totalPaginasSubtareas > 1 && (
              <div className="flex items-center gap-6">
                <div className="w-40 flex justify-end">
                  {paginaSegura > 0 && (
                    <button
                      type="button"
                      onClick={() => setPaginaSubtareas((p) => Math.max(0, p - 1))}
                      className="anillo-foco px-4 py-1.5 rounded-xl bg-white border-2 border-borde font-bold text-lg hover:bg-gray-100 cursor-pointer"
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
                      className="anillo-foco px-4 py-1.5 rounded-xl bg-white border-2 border-borde font-bold text-lg hover:bg-gray-100 cursor-pointer"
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
          {!soloLectura && tareaOriginal && (
            <button
              type="button"
              onClick={irAConfirmarBorrado}
              className="anillo-foco px-6 py-3 rounded-2xl border-2 border-red-800 bg-red-600 hover:bg-red-700 text-white text-2xl font-bold shadow-sm transition cursor-pointer shrink-0"
            >
              Borrar
            </button>
          )}
          {soloLectura && !puedeEditar && sesion.user.role !== 'student' && (
            <p role="status" className="text-lg font-medium text-gray-800">
              Esta tarea la creó otra persona; solo ella puede cambiarla.
            </p>
          )}
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="anillo-foco px-6 py-3 rounded-2xl border-2 border-azul-oscuro bg-white hover:bg-fondo text-azul-oscuro text-2xl font-bold transition cursor-pointer shrink-0"
          >
            {soloLectura ? 'Volver' : 'Cancelar'}
          </button>

          {soloLectura && puedeEditar && (
            <BotonPictograma
              accion="editar"
              tamano="pequeno"
              orientacion="horizontal"
              aria-label="Editar tarea"
              onClick={() => setSoloLectura(false)}
              className="anillo-foco px-7 py-2 rounded-2xl border-2 border-azul-oscuro bg-azul-oscuro hover:opacity-95 text-white text-2xl font-bold shadow-md transition cursor-pointer shrink-0 [&>img]:rounded-full [&>img]:bg-amarillo-pastel [&>img]:p-1"
            />
          )}

          {!soloLectura && (
            <button
              type="submit"
              form="form-modificar-tarea"
              disabled={guardando}
              className="anillo-foco px-7 py-3 rounded-2xl border-2 border-azul-oscuro bg-azul-oscuro hover:opacity-95 text-white text-2xl font-bold shadow-md transition cursor-pointer shrink-0"
            >
              {guardando ? 'Guardando…' : 'Guardar cambios'}
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}