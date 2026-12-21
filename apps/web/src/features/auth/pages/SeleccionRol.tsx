import type { ReactNode } from 'react';
import PanelLateral from '../../../components/layout/PanelLateral';
import BotonAccesibilidad from '../../accessibility/BotonAccesibilidad';
import { PictogramaNavegacion } from '../../../components/ui/BotonPictograma';
import type { AccionNavegacion } from '../../../components/ui/pictogramasNavegacion';

interface SeleccionRolProps {
  onSeleccionarEstudiante: () => void;
  onSeleccionarTutor: () => void;
  onSeleccionarFamilia: () => void;
  onSeleccionarAdmin: () => void;

}

interface Rol {
  id: string;
  nombre: string;
  descripcion: ReactNode;
  /** Clase completa (Tailwind necesita ver el nombre entero para generarla). */
  color: string;
  pictograma: AccionNavegacion;
  onClick?: () => void;
}

// @container: cada tarjeta decide su disposición por su propio ancho. Si cabe, pictograma
// a la izquierda y texto a la derecha; si no (pantalla estrecha o letra grande),
// pictograma arriba y texto debajo, así el nombre del rol nunca se sale.
const CLASE_TARJETA =
  'anillo-foco @container flex min-h-[clamp(110px,17vh,180px)] w-full items-center justify-center rounded-[28px] border border-borde p-[clamp(10px,1.4vw,24px)] transition-[transform,box-shadow] duration-200 ease-[ease] hover:-translate-y-1 hover:shadow-[0_6px_14px_rgba(0,0,0,0.15)]';

export default function SeleccionRol({ onSeleccionarEstudiante,onSeleccionarTutor,onSeleccionarFamilia,onSeleccionarAdmin }: SeleccionRolProps) {
  const roles: Rol[] = [
    {
      id: 'estudiante',
      pictograma: 'estudiante',
      nombre: 'Estudiante',
      descripcion: 'Accede a tu agenda',
      color: 'bg-azul-claro',
      onClick: onSeleccionarEstudiante,
    },
    {
      id: 'tutor',
      pictograma: 'tutor',
      nombre: 'Tutor',
      descripcion: 'Acompaña y organiza',
      color: 'bg-verde-agua',
      onClick: onSeleccionarTutor,
    },
    {
      id: 'familia',
      pictograma: 'familia',
      nombre: 'Familia',
      descripcion: 'Consulta y da apoyo',
      color: 'bg-salmon',
      onClick: onSeleccionarFamilia,
    },
    {
      id: 'admin',
      pictograma: 'administrador',
      nombre: 'Administrador',
      descripcion: 'Gestión del Sistema',
      color: 'bg-amarillo-pastel',
      onClick: onSeleccionarAdmin,
    },


  ];

  return (
    // h-dvh + overflow-hidden en el contenedor: la pantalla mide lo que la ventana, sin scroll
    <div className="flex h-dvh w-full overflow-hidden">
      <PanelLateral />

      {/* Parte derecha */}
      <main className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-y-auto bg-crema px-[2.5vw] pt-[clamp(72px,14vh,140px)] pb-[4vh]">
        <BotonAccesibilidad />

        <div className="w-full max-w-[900px] text-center">
          <h2 className="mb-[2.5vh] text-subtitulo font-normal text-[#111] italic">
            BIENVENIDO A ANTICIPA TU DIA
          </h2>
          <h3 className="mb-[5vh] text-titulo leading-tight font-bold text-black">
            ¿Como quieres entrar?
          </h3>

          {/* Siempre 2 x 2: los cuatro roles se ven a la vez y en el mismo orden */}
          <div className="grid grid-cols-2 gap-[clamp(12px,2.2vw,36px)]">
            {roles.map((rol) => (
              <button
                key={rol.id}
                className={`${CLASE_TARJETA} ${rol.color}`}
                onClick={rol.onClick}
              >
                <div className="flex w-full flex-col items-center gap-2 @[26rem]:flex-row @[26rem]:gap-4">
                <div className="flex size-[clamp(64px,min(5.5vw,11vh),104px)] shrink-0 items-center justify-center rounded-2xl bg-white">
                  {/* HU-69: cada rol se reconoce por su pictograma */}
                  <PictogramaNavegacion accion={rol.pictograma} className="size-[92%]!" />
                </div>
                <div className="min-w-0 flex-1 text-center">
                  <h4 className="mb-1 text-tarjeta leading-tight font-bold text-black">
                    {rol.nombre}
                  </h4>
                  <p className="text-tarjeta-detalle leading-[1.15] text-[#111]">
                    {rol.descripcion}
                  </p>
                </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}