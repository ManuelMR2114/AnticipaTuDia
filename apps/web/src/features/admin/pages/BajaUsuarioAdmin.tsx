import { useState } from 'react';
import type { SessionResponse, UserSummary } from '@agenda/shared';
import { darDeBajaUsuario } from '../../../lib/api/users';
import ListaUsuarios from '../components/ListaUsuarios';
import { useUsuarios } from '../hooks/useUsuarios';

interface BajaUsuarioProps {
  // Sesión del administrador que es el token que exige la API para dar de baja
  sesion: SessionResponse;
}


// Botones de cada fila de la lista
const claseBotonPrimario = 'anillo-foco h-[clamp(36px,4vh,52px)] rounded-xl border-[1.5px] border-azul-oscuro bg-azul-oscuro px-5 text-[clamp(14px,1vw,20px)] font-semibold text-white disabled:opacity-50';
const claseBotonSecundario = 'anillo-foco h-[clamp(36px,4vh,52px)] rounded-xl border-[1.5px] border-borde bg-transparent px-5 text-[clamp(14px,1vw,20px)] font-semibold text-black disabled:opacity-50';
const clasePapelera ='anillo-foco inline-flex h-[clamp(48px,5.2vh,60px)] items-center justify-center rounded-xl border-[1.5px] border-red-300 bg-red-50/80 px-3.5 text-red-700 transition-colors hover:border-red-500 hover:bg-red-100 disabled:opacity-50';
function IconoPapelera() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-[26px] shrink-0"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function BajaUsuarioAdmin({ sesion }: BajaUsuarioProps) {

  // Representa la lista de usuarios con su id guardado
  const { usuarios, cargando, error: errorCarga, recargar } = useUsuarios(sesion);

  // Para evitar fallos de dar de baja a un usuario sin querer, definimos esta variable para mostrar los botones de doble verificación, es decir, confirmar o cancelar. Así prevenimos el error.
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
  
  // Cuando la baja del usuario se está procesando, usamos esta varible para bloquear los botones para evitar envíos duplicados
  const [enviandoId, setEnviandoId] = useState<string | null>(null);

  // Mensajes de error o confirmación de la baja
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');

  const darDeBaja = async (usuario: UserSummary) => {

    // Limpiamos mensajes previos y bloqueamos los botones
    setError('');
    setExito('');
    setEnviandoId(usuario.id);

    try {
      
      // Se obtiene el id del usuario que el administrador ha elegido en la lista

      const response = await darDeBajaUsuario(sesion.accessToken, usuario.id);

      // Si la API responde con error, mostramos el mensaje según el código HTTP devuelto por el backend
      if (!response.ok) {
        if (response.status === 401) {

          setError('Tu sesión ha caducado. Vuelve a entrar');

        } else if (response.status === 403) {

          setError('No tienes permiso para dar de baja usuarios');

        } else if (response.status === 400) {

          setError('No puedes dar de baja tu propio usuario');

        } else if (response.status === 404) {

          setError('No se ha encontrado ningún usuario con ese identificador');

        } else if (response.status === 503) {

          setError('Servicio no disponible');

        } else {

          setError('No se pudo completar la baja del usuario');

        }
        return;
      }

      setExito(`${usuario.fullName} se ha dado de baja correctamente`);
      
      // Recargamos la lista para que desaparezca con la funcion cargar definida en useUsuarios a traves de recargar
      await recargar();

    } catch {

      setError('No se pudo conectar con el servidor');

    } finally {

      // Da igual lo que pase, desbloqueamos los botones y cerramos la confirmación
      setEnviandoId(null);
      setConfirmandoId(null);
    }
  };

  return (
    <div>
      {/* Cabecera */}
      <div className="mb-[4vh] text-left">
        <h2 className="mb-[1.1vh] text-titulo font-bold leading-tight text-black">Baja de usuario</h2>
        <p className="text-subtitulo font-normal italic text-black">
          Elige al usuario que deseas desactivar
        </p>
      </div>

      {/* Error y éxito */}
        {(error || exito) && (
        <div className="mb-[2vh] flex w-full max-w-[520px] items-center">
          {error && (
            <div
              role="alert"
              className="w-full rounded-xl border border-red-400 bg-red-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-red-700"
            >
              {error}
            </div>
          )}

          {exito && (
            <div
              role="status"
              className="w-full rounded-xl border border-green-400 bg-green-100 px-4 py-3 text-[clamp(16px,1.2vw,24px)] font-semibold leading-snug text-green-700"
            >
              {exito}
            </div>
          )}

        </div>
        )}

      {/* Lista con solo los usuarios activos */}
      <ListaUsuarios
        usuarios={usuarios.filter((usuario) => usuario.deactivatedAt === null)}
        cargando={cargando}
        error={errorCarga}
        renderAccion={(usuario) => {
          
          // El administrador no puede darse de baja a sí mismo 
          if (usuario.id === sesion.user.id) {
            return <span className="text-[clamp(13px,0.9vw,18px)] italic text-black">Tu usuario</span>;
          }

          // Confirmar o cancelar
          if (confirmandoId === usuario.id) {
            return (
              <div className="flex gap-3">
                <button type="button" className={claseBotonPrimario} disabled={enviandoId !== null} onClick={() => darDeBaja(usuario)}>
                  {enviandoId === usuario.id ? 'Procesando...' : 'Confirmar baja'}
                </button>
                <button type="button" className={claseBotonSecundario} disabled={enviandoId !== null} onClick={() => setConfirmandoId(null)}>
                  Cancelar
                </button>
              </div>
            );
          }

          // Pedir la baja
          return (
            <button type="button" className={clasePapelera} disabled={enviandoId !== null} onClick={() => setConfirmandoId(usuario.id)}>
              <IconoPapelera />
            </button>
          );
        }}
      />
    </div>
    
  );
}