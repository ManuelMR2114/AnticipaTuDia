import { useEffect, useRef, useState } from 'react';
import {
  FONTS,
  PALETTES,
  TEXT_SIZES,
  type AccessibilityPreferences,
  type UpdateAccessibilityPreferencesRequest,
} from '@agenda/shared';
import { guardarPreferencias, leerPreferencias } from '../../../lib/api/preferences';

type Opciones = Required<UpdateAccessibilityPreferencesRequest>;

type Resultado =
  | { ok: true; datos: AccessibilityPreferences }
  | { ok: false; mensaje: string };

function esPreferencias(datos: unknown, studentId: string): datos is AccessibilityPreferences {
  if (typeof datos !== 'object' || datos === null) return false;
  const p = datos as Record<string, unknown>;
  return (
    p.studentId === studentId &&
    typeof p.textSize === 'string' &&
    (TEXT_SIZES as readonly string[]).includes(p.textSize) &&
    typeof p.font === 'string' &&
    (FONTS as readonly string[]).includes(p.font) &&
    typeof p.palette === 'string' &&
    (PALETTES as readonly string[]).includes(p.palette)
  );
}

async function resolver(
  peticion: Promise<Response>,
  studentId: string,
  mensajeGenerico: string,
): Promise<Resultado> {
  try {
    const response = await peticion;
    if (!response.ok) {
      if (response.status === 401) return { ok: false, mensaje: 'Tu sesión ha caducado. Vuelve a entrar' };
      if (response.status === 403) return { ok: false, mensaje: 'No tienes acceso al perfil de este alumno' };
      if (response.status === 503) return { ok: false, mensaje: 'Servicio no disponible' };
      return { ok: false, mensaje: mensajeGenerico };
    }
    const datos: unknown = await response.json();
    if (!esPreferencias(datos, studentId)) {
      return { ok: false, mensaje: 'La API ha devuelto un formato inesperado' };
    }
    return { ok: true, datos };
  } catch {
    return { ok: false, mensaje: 'No se pudo conectar con el servidor' };
  }
}

/**
 * Preferencias de accesibilidad de un alumno (HU-60). Cada cambio se muestra al
 * momento y se guarda solo; si falla, la opción vuelve a su último valor guardado.
 * Para cambiar de alumno hay que montar de nuevo el componente (key).
 */
export function usePreferenciasAlumno(token: string, studentId: string) {
  const [preferencias, setPreferencias] = useState<AccessibilityPreferences | null>(null);
  const [errorCarga, setErrorCarga] = useState('');
  const [errorGuardado, setErrorGuardado] = useState('');
  const [estado, setEstado] = useState<'inicial' | 'guardando' | 'guardado'>('inicial');

  const alumnoActivo = useRef(studentId);
  const guardadas = useRef<AccessibilityPreferences | null>(null);
  // Las peticiones van de una en una: así el último cambio pulsado es el que queda
  const cola = useRef<Promise<void>>(Promise.resolve());
  const pendientes = useRef(0);

  useEffect(() => {
    alumnoActivo.current = studentId;
    if (!studentId) return;

    let cancelada = false;
    resolver(
      leerPreferencias(token, studentId),
      studentId,
      'No se pudieron cargar las preferencias',
    ).then((r) => {
      if (cancelada || alumnoActivo.current !== studentId) return;
      if (r.ok) {
        guardadas.current = r.datos;
        setPreferencias(r.datos);
        setErrorCarga('');
      } else {
        setErrorCarga(r.mensaje);
      }
    });
    return () => {
      cancelada = true;
    };
  }, [token, studentId]);

  // Cada cambio se ve al momento y se guarda solo, enviando únicamente ese campo (PA-60.4)
  const cambiar = <C extends keyof Opciones>(campo: C, valor: Opciones[C]): void => {
    if (!studentId) return;
    const objetivoId = studentId;

    setPreferencias((previas) => previas && { ...previas, [campo]: valor });
    setErrorGuardado('');
    setEstado('guardando');
    pendientes.current += 1;

    cola.current = cola.current.then(async () => {
      const r = await resolver(
        guardarPreferencias(token, objetivoId, { [campo]: valor }),
        objetivoId,
        'No se pudo guardar el cambio',
      );
      pendientes.current -= 1;

      if (alumnoActivo.current === objetivoId) {
        if (r.ok) {
          guardadas.current = r.datos;
        } else {
          const anterior = guardadas.current;
          setErrorGuardado(r.mensaje);
          // Si entretanto se ha elegido otra opción, esa se respeta
          setPreferencias((previas) =>
            previas && anterior && previas[campo] === valor
              ? { ...previas, [campo]: anterior[campo] }
              : previas,
          );
        }
        if (pendientes.current === 0) setEstado('guardado');
      }
    });
  };

  return { preferencias, errorCarga, errorGuardado, estado, cambiar };
}