import { useEffect, useState } from 'react';
import PanelLateral from '../../../components/layout/PanelLateral';
import BotonAccesibilidad from '../../accessibility/BotonAccesibilidad';
import TarjetaSeleccion from '../../../components/ui/TarjetaSeleccion';
import type { Classroom } from '@agenda/shared';
import { listarAulas } from '../../../lib/api/classrooms';

interface InicioSesionClaseProps {
  onVolver: () => void;

  //se avisa App que en el aula se ha seleccionado alumno
  onSeleccionarClase: (aula: Classroom) => void;
}

//distintos colores para los fondos de las tarjetas de clase
const COLORES_TARJETA = ['bg-amarillo-pastel', 'bg-azul-claro', 'bg-verde-agua', 'bg-salmon'];

// Máximo de clases por página
const POR_PAGINA = 4;

//se saca la inicial de la clase para ponerla en el icono
const obtenerInicial = (nombre: string): string =>
  nombre.replace(/^Aula\s+/i, '').charAt(0).toUpperCase();

export default function InicioSesionClase({ onVolver, onSeleccionarClase }: InicioSesionClaseProps) {
  const [clases, setClases] = useState<Classroom[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [paginaActual, setPaginaActual] = useState<number>(0);

  //al abrir pido las clases a la api
  useEffect(() => {
    //por si te sales antes de q cargen se aborta la peticion
    const controlador = new AbortController();

    const cargarClases = async (): Promise<void> => {
      try {
        const respuesta = await listarAulas(controlador.signal);
        if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);

        const datos: Classroom[] = await respuesta.json();
        setClases(datos);
      } catch (e) {
        //se diferencia el error por aborto, del error de que la solicitud ha fallado
        if ((e as Error).name !== 'AbortError') {
          console.error('Error al cargar las clases:', e);
          setError('No se han podido cargar las clases. Inténtalo de nuevo.');
        }
      } finally {
        if (!controlador.signal.aborted) setCargando(false);
      }
    };

    cargarClases();
    return () => controlador.abort();
  }, []);

  // Paginación
  const totalPaginas = Math.max(1, Math.ceil(clases.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas - 1);
  const inicio = paginaSegura * POR_PAGINA;
  const clasesVisibles = clases.slice(inicio, inicio + POR_PAGINA);

  return (
    <div className="flex min-h-screen w-full">
      <PanelLateral />

      <main className="relative flex w-[62%] flex-col items-center justify-start bg-crema pt-[16vh]">
        <button
          className="anillo-foco absolute top-[7vh] left-[4.9vw] flex size-[clamp(56px,4.5vw,90px)] items-center justify-center rounded-full border-2 border-borde bg-transparent text-borde transition-[transform,background-color] duration-200 ease-[ease] hover:-translate-x-[3px] hover:bg-black/5"
          onClick={onVolver}
          aria-label="Volver a la selección de rol"
        >
          <svg
            className="size-[52%]"
            viewBox="0 0 48 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M40 24H8M20 12L8 24l12 12" />
          </svg>
        </button>

        <BotonAccesibilidad />

        <div className="w-full px-[2.5vw] text-center">
          <h2 className="mb-[5vh] text-titulo font-bold text-black">Elige tu clase</h2>
          <p className="mb-[5vh] text-subtitulo font-normal text-[#111] italic">
            Selecciona el aula a la que perteneces
          </p>

          {/*posibles estados de las clases cargando/error/sin clases */}
          {cargando && (
            <p role="status" className="text-subtitulo text-[#111]">
              Cargando clases…
            </p>
          )}
          {error && (
            <p role="alert" className="text-subtitulo text-[#111]">
              {error}
            </p>
          )}
          {!cargando && !error && clases.length === 0 && (
            <p className="text-subtitulo text-[#111]">Todavía no hay clases disponibles.</p>
          )}

          <div className="grid min-h-[calc(2*clamp(110px,13vh,150px)_+_7.9vh)] grid-cols-[repeat(2,minmax(0,380px))] content-start items-stretch justify-center gap-x-[4vw] gap-y-[7.9vh]">
            {clasesVisibles.map((clase, indice) => (
              <TarjetaSeleccion
                key={clase.id}
                color={COLORES_TARJETA[(inicio + indice) % COLORES_TARJETA.length]}
                inicial={obtenerInicial(clase.name)}
                titulo={clase.name}
                subtitulo={clase.groupName}
                ariaLabel={`Acceder al ${clase.name}`}
                onClick={() => onSeleccionarClase(clase)}
              />
            ))}
          </div>

          {/* Paginación: solo si hay más de 4 clases */}
          {totalPaginas > 1 && (
            <div className="mt-[4vh] flex items-center justify-center gap-6">
              <div className="flex w-40 justify-end">
                {paginaSegura > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.max(0, p - 1))}
                    className="anillo-foco cursor-pointer rounded-xl border-2 border-gray-800 bg-white px-5 py-2 text-lg font-bold hover:bg-gray-100"
                  >
                    ← Anteriores
                  </button>
                )}
              </div>

              <span className="whitespace-nowrap text-lg font-semibold text-gray-700">
                Página {paginaSegura + 1} de {totalPaginas}
              </span>

              <div className="flex w-40 justify-start">
                {paginaSegura < totalPaginas - 1 && (
                  <button
                    type="button"
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas - 1, p + 1))}
                    className="anillo-foco cursor-pointer rounded-xl border-2 border-gray-800 bg-white px-5 py-2 text-lg font-bold hover:bg-gray-100"
                  >
                    Siguientes →
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}