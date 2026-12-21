import { useEffect, useState } from 'react';
import BotonPictograma, { PictogramaNavegacion } from '../../../components/ui/BotonPictograma';
import PanelLateral from '../../../components/layout/PanelLateral';
import BotonAccesibilidad from '../../accessibility/BotonAccesibilidad';
import TarjetaSeleccion from '../../../components/ui/TarjetaSeleccion';
import AvatarAlumno from '../../../components/ui/AvatarAlumno';
import type { Classroom, ClassroomStudent } from '@agenda/shared';
import { listarAlumnosAula } from '../../../lib/api/classrooms';

interface SeleccionEstudianteProps {
  // Aula elegida en la pantalla anterior
  aula: Classroom;
  onVolver: () => void;
  // Mensaje si el alumno elegido no puede entrar todavía
  aviso?: string | null;
  // Avisa a App de qué alumno se ha elegido
  onSeleccionarEstudiante: (estudiante: ClassroomStudent) => void;
}

// Colores en el orden del diseño: rosa, azul, verde, salmón
const COLORES_TARJETA = ['bg-rosa-palo', 'bg-azul-claro', 'bg-verde-agua', 'bg-salmon'];

// Máximo de alumnos por página
const POR_PAGINA = 4;

export default function SeleccionEstudiante({
  aula,
  onVolver,
  aviso,
  onSeleccionarEstudiante,
}: SeleccionEstudianteProps) {
  const [estudiantes, setEstudiantes] = useState<ClassroomStudent[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [paginaActual, setPaginaActual] = useState<number>(0);

  // Al abrir la pantalla, pide los alumnos del aula elegida
  useEffect(() => {
    const controlador = new AbortController();

    const cargarEstudiantes = async (): Promise<void> => {
      try {
        const respuesta = await listarAlumnosAula(aula.id, controlador.signal);
        if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);

        const datos: ClassroomStudent[] = await respuesta.json();
        setEstudiantes(datos);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') {
          console.error('Error al cargar los estudiantes:', e);
          setError('No se han podido cargar los nombres. Inténtalo de nuevo.');
        }
      } finally {
        if (!controlador.signal.aborted) setCargando(false);
      }
    };

    cargarEstudiantes();
    return () => controlador.abort();
  }, [aula.id]);

  const totalPaginas = Math.max(1, Math.ceil(estudiantes.length / POR_PAGINA));
  const paginaSegura = Math.min(paginaActual, totalPaginas - 1);
  const inicio = paginaSegura * POR_PAGINA;
  const estudiantesVisibles = estudiantes.slice(inicio, inicio + POR_PAGINA);

  return (
    <div className="flex min-h-screen w-full">
      <PanelLateral />

      <main className="relative flex w-[62%] flex-col items-center justify-start bg-crema pt-[16vh]">
        <button
          className="anillo-foco absolute top-[7vh] left-[4.9vw] flex size-[clamp(72px,6vw,112px)] items-center justify-center rounded-full border-2 border-borde bg-transparent text-borde transition-[transform,background-color] duration-200 ease-[ease] hover:-translate-x-[3px] hover:bg-black/5"
          onClick={onVolver}
          aria-label="Volver a la selección de clase"
        >
          <PictogramaNavegacion accion="volver" className="size-[80%]! rounded-full" />
        </button>

        <BotonAccesibilidad />

        <div className="w-full px-[2.5vw] text-center">
          <h2 className="mb-[5vh] text-titulo font-bold text-black">¿Quien eres?</h2>
          <p className="mb-[1.5vh] text-subtitulo font-normal text-[#111] italic">
            Busca tu nombre y toca tu tarjeta
          </p>

          {/* Hueco reservado siempre para el aviso: así, cuando aparece, las tarjetas no se mueven
              y el alumno las sigue encontrando en el mismo sitio */}
          <div className="mx-auto mb-[2vh] flex min-h-[calc(var(--text-subtitulo)*2.75+20px)] w-full max-w-[820px] items-center justify-center">
            {aviso && (
              <p
                role="alert"
                className="w-full rounded-xl border-2 border-amber-500 bg-amber-100 px-4 py-2 text-subtitulo font-semibold leading-snug text-amber-950"
              >
                {aviso}
              </p>
            )}
          </div>

          {/* Estados: cargando / error / sin alumnos */}
          {cargando && (
            <p role="status" className="text-subtitulo text-[#111]">
              Cargando nombres…
            </p>
          )}
          {error && (
            <p role="alert" className="text-subtitulo text-[#111]">
              {error}
            </p>
          )}
          {!cargando && !error && estudiantes.length === 0 && (
            <p className="text-subtitulo text-[#111]">Todavía no hay estudiantes en esta clase.</p>
          )}

          <div className="grid min-h-[calc(2*clamp(110px,13vh,150px)_+_7.9vh)] grid-cols-[repeat(2,minmax(0,380px))] content-start items-stretch justify-center gap-x-[4vw] gap-y-[7.9vh]">
            {estudiantesVisibles.map((estudiante, indice) => (
              <TarjetaSeleccion
                key={estudiante.id}
                color={COLORES_TARJETA[(inicio + indice) % COLORES_TARJETA.length]}
                imagen={
                  // HU-67: el alumno se reconoce por su avatar (el mismo que ve su tutor)
                  <AvatarAlumno
                    studentId={estudiante.id}
                    nombre={estudiante.fullName}
                    decorativo
                    className="size-[clamp(76px,6.5vw,112px)]!"
                  />
                }
                titulo={estudiante.fullName}
                subtitulo="Estudiante"
                ariaLabel={`Entrar como ${estudiante.fullName}`}
                onClick={() => onSeleccionarEstudiante(estudiante)}
              />
            ))}
          </div>

          {totalPaginas > 1 && (
            <div className="mt-[4vh] flex items-center justify-center gap-6">
              <div className="flex w-40 justify-end">
                {paginaSegura > 0 && (
                  <BotonPictograma
                    accion="anterior"
                    texto="Anteriores"
                    orientacion="horizontal"
                    tamano="pequeno"
                    onClick={() => setPaginaActual((p) => Math.max(0, p - 1))}
                    className="anillo-foco cursor-pointer rounded-xl border-2 border-gray-800 bg-white px-4 py-1.5 text-lg font-bold hover:bg-gray-100"
                  />
                )}
              </div>

              <span className="whitespace-nowrap text-lg font-semibold text-gray-700">
                Página {paginaSegura + 1} de {totalPaginas}
              </span>

              <div className="flex w-40 justify-start">
                {paginaSegura < totalPaginas - 1 && (
                  <BotonPictograma
                    accion="siguiente"
                    texto="Siguientes"
                    orientacion="horizontal"
                    tamano="pequeno"
                    onClick={() => setPaginaActual((p) => Math.min(totalPaginas - 1, p + 1))}
                    className="anillo-foco cursor-pointer rounded-xl border-2 border-gray-800 bg-white px-4 py-1.5 text-lg font-bold hover:bg-gray-100"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}