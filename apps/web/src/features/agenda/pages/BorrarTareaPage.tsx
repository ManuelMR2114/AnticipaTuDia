import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import type { SessionResponse } from '@agenda/shared';
import type { Pictogram } from '../../../../../../packages/shared/dist/pictograms';
import { listarPictogramas } from '../../../lib/api/pictograms';
import { eliminarTarea } from '../../../lib/api/tasks';
import { leerEstadoAgenda, rutaAgenda, rutaModificarTarea } from './estadoAgenda';

interface BorrarTareaPageProps {
  sesion: SessionResponse;
}


export default function BorrarTareaPage({ sesion }: BorrarTareaPageProps) {
  const { estudianteId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const state = leerEstadoAgenda(location.state);
  const tarea = state.tareaExistente;

  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pictograma, setPictograma] = useState<Pictogram | undefined>(undefined);

  useEffect(() => {
    const pictogramaId = tarea?.pictogramaId;
    if (!pictogramaId) return;

    let cancelada = false;
    listarPictogramas()
      .then(async (res) => {
        if (cancelada || !res.ok) return;
        const data: unknown = await res.json();
        if (cancelada || !Array.isArray(data)) return;
        setPictograma((data as Pictogram[]).find((p) => p.id === pictogramaId));
      })
      .catch(() => {});
    return () => {
      cancelada = true;
    };
  }, [tarea?.pictogramaId]);

  const volverAAgenda = () =>
    navigate(rutaAgenda(estudianteId ?? ''), {
      replace: true,
      state: { nombreAlumno: state.nombreAlumno },
    });

 
  const cancelar = () =>
    navigate(rutaModificarTarea(estudianteId ?? ''), {
      replace: true,
      state: {
        nombreAlumno: state.nombreAlumno,
        tareaExistente: tarea,
        subtareasExistentes: state.subtareasExistentes,
      },
    });

  const confirmarBorrado = async () => {
    if (!tarea || borrando) return;
    setBorrando(true);
    setError(null);
    try {
      const response = await eliminarTarea(sesion.accessToken, tarea.id);
      if (!response.ok) {
        setError(
          response.status === 401 || response.status === 403
            ? 'No tienes permiso para borrar esta tarea.'
            : response.status === 503
              ? 'Servicio no disponible. Inténtalo de nuevo.'
              : 'No se pudo borrar la tarea.',
        );
        return;
      }
      volverAAgenda();
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setBorrando(false);
    }
  };

  if (!tarea) {
    return (
      <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col items-center justify-center gap-4 p-6">
        <p role="alert" className="text-2xl font-bold text-gray-800">
          No hay ninguna tarea seleccionada para borrar.
        </p>
        <button
          type="button"
          onClick={volverAAgenda}
          className="py-2.5 px-6 rounded-xl bg-white hover:bg-gray-100 text-gray-900 border-2 border-gray-800 text-lg font-bold transition cursor-pointer"
        >
          Volver a la agenda
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#F7F4E9] flex flex-col justify-between p-6 select-none">
      <header className="flex items-center justify-between w-full shrink-0 h-20">
        <div className="flex items-center gap-5 min-w-0">
          <img
            src="/logo-app-sin-fondo.png"
            alt="AnticipaTuDía"
            className="w-16 h-16 object-contain shrink-0"
          />
          <h1 className="text-4xl font-bold text-gray-900 truncate">Borrar tarea</h1>
        </div>
      </header>

      <main
        role="alertdialog"
        aria-label="Confirmar borrado de la tarea"
        className="flex-1 min-h-0 max-w-2xl w-full mx-auto flex flex-col items-center justify-center text-center gap-4 px-4"
      >
        {pictograma?.imageUrl ? (
          <img
            src={pictograma.imageUrl}
            alt={pictograma.name}
            className="size-pic-principal rounded-2xl object-contain bg-white border-2 border-gray-800 p-3 shadow-xs shrink-0"
          />
        ) : pictograma?.name ? (
          <div className="size-pic-principal rounded-2xl bg-white border-2 border-gray-800 flex items-center justify-center text-xl font-extrabold text-gray-900 px-2 shrink-0">
            {pictograma.name}
          </div>
        ) : null}

        <div className="space-y-1 max-w-xl">
          <p className="text-2xl font-bold text-gray-800">
            ¿Seguro que quieres borrar la tarea? No se puede deshacer.
          </p>
          <h2 className="text-3xl font-extrabold text-gray-900 break-words">{tarea.titulo}</h2>
        </div>

        {error && (
          <p role="alert" className="text-xl font-bold text-red-800">
            {error}
          </p>
        )}

        <div className="flex flex-col items-center gap-3 pt-2 w-full max-w-xs">
          <button
            type="button"
            autoFocus
            disabled={borrando}
            onClick={confirmarBorrado}
            className="w-full py-2.5 px-6 rounded-xl border-2 border-red-800 bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xl font-extrabold transition cursor-pointer disabled:opacity-50"
          >
            {borrando ? 'Borrando…' : 'Sí, borrar'}
          </button>

          <button
            type="button"
            disabled={borrando}
            onClick={cancelar}
            className="w-full py-2.5 px-6 rounded-xl bg-white hover:bg-gray-100 active:scale-[0.98] text-gray-900 border-2 border-gray-800 text-lg font-bold transition cursor-pointer disabled:opacity-50"
          >
            No, volver
          </button>
        </div>
      </main>

      <div className="h-4 shrink-0" aria-hidden="true" />
    </div>
  );
}