import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FONTS, type AccessibilityPreferences, type Font, type Palette } from '@agenda/shared';
import { ContextoAccesibilidad, type TamanoTexto } from './useAccesibilidad';


//clave con las que se guardan las preferencias en el navegador 
const CLAVE_ALMACENAMIENTO = 'anticipatudia:accesibilidad';

//orden en el que cambia el tamaño de texto 
const CICLO_TEXTO: TamanoTexto[] = ['normal', 'grande', 'muy-grande'];

interface Preferencias {
  tamanoTexto: TamanoTexto;
  altoContraste: boolean;
  fuente: Font;
}

//lee las preferencias guardadas */
function leerPreferencias(): Preferencias {

  //valores por defecto 
  const porDefecto: Preferencias = {
    tamanoTexto: 'normal',
    altoContraste: window.matchMedia?.('(prefers-contrast: more)').matches ?? false,
    fuente: 'sansation',
  };


  try {
    const guardado = localStorage.getItem(CLAVE_ALMACENAMIENTO);
    if (!guardado) return porDefecto;

    const datos = JSON.parse(guardado) as Partial<Preferencias>;
    return {
      tamanoTexto: CICLO_TEXTO.includes(datos.tamanoTexto as TamanoTexto)
        ? (datos.tamanoTexto as TamanoTexto)
        : porDefecto.tamanoTexto,
      altoContraste:
        typeof datos.altoContraste === 'boolean' ? datos.altoContraste : porDefecto.altoContraste,
      fuente: FONTS.includes(datos.fuente as Font) ? (datos.fuente as Font) : porDefecto.fuente,
    };
  } catch {
    return porDefecto;
  }
}




export default function AccesibilidadProvider({ children }: { children: ReactNode }) {

  //se pasa la funcion para que solo lea el almacenamiento una vez, al arrancar
  // Preferencias del dispositivo: las que se tocan con el botón de accesibilidad.
  // Son las únicas que se guardan en localStorage.
  const [dispositivo, setDispositivo] = useState<Preferencias>(leerPreferencias);

  // HU-60: preferencias del alumno con sesión abierta, leídas de la API
  // (profiles.accessibility_prefs). Solo viven en memoria mientras dura su
  // sesión: nunca se guardan en el navegador, porque la tableta la comparten
  // varios alumnos y el personal.
  const [alumno, setAlumno] = useState<Preferencias | null>(null);
  // HU-63: paleta de colores del alumno (data-tema). Sin alumno, la de por defecto.
  const [paletaAlumno, setPaletaAlumno] = useState<Palette | null>(null);

  const preferencias = alumno ?? dispositivo;

  //cada vez que se cambian las preferencias se aplican al html
  useEffect(() => {
    const raiz = document.documentElement;

    //el index.css escucha estos atributos y escala el texto, cambia los colores o la fuente
    raiz.dataset.texto = preferencias.tamanoTexto;
    raiz.dataset.contraste = preferencias.altoContraste ? 'alto' : 'normal';
    raiz.dataset.fuente = preferencias.fuente;
  }, [preferencias]);

  useEffect(() => {
    document.documentElement.dataset.tema = paletaAlumno ?? 'suave';
  }, [paletaAlumno]);

  // Solo se guarda lo del dispositivo, nunca lo del alumno
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(dispositivo));
    } catch {
      // almacenamiento bloqueado: se aplica igual, solo que no se recuerda
    }
  }, [dispositivo]);

  // Los botones cambian la capa que se está viendo: durante la sesión de un
  // alumno, solo esa sesión; si no, las del dispositivo.
  const cambiar = (cambio: (previas: Preferencias) => Preferencias): void => {
    if (alumno) setAlumno((previas) => previas && cambio(previas));
    else setDispositivo(cambio);
  };

  //avanza al siguienten nivel de texto
  const alternarTamanoTexto = (): void =>
    cambiar((previas) => ({
      ...previas,
      tamanoTexto: CICLO_TEXTO[(CICLO_TEXTO.indexOf(previas.tamanoTexto) + 1) % CICLO_TEXTO.length],
    }));


  //invierte el estado del alto contraste
  const alternarContraste = (): void =>
    cambiar((previas) => ({ ...previas, altoContraste: !previas.altoContraste }));

  // HU-60: aplica las preferencias que el tutor ha guardado para el alumno.
  // La paleta «intensa» es el alto contraste de la app.
  const aplicarPreferencias = useCallback((p: AccessibilityPreferences): void => {
    setAlumno({
      tamanoTexto: p.textSize,
      altoContraste: p.palette === 'intensa',
      fuente: p.font,
    });
    setPaletaAlumno(p.palette);
  }, []);

  // Al cerrar la sesión del alumno (o entrar otro usuario) se vuelve a las del dispositivo
  const restablecerPreferencias = useCallback((): void => {
    setAlumno(null);
    setPaletaAlumno(null);
  }, []);


  return (
    <ContextoAccesibilidad.Provider
      value={{
        ...preferencias,
        alternarTamanoTexto,
        alternarContraste,
        aplicarPreferencias,
        restablecerPreferencias,
      }}
    >
      {children}
    </ContextoAccesibilidad.Provider>
  );
}
