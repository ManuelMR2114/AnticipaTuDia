import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { FONTS, type AccessibilityPreferences, type Font } from '@agenda/shared';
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
  const [preferencias, setPreferencias] = useState<Preferencias>(leerPreferencias);

  //cada vez que se cambian las preferencias se aplican al html y las guarda
  useEffect(() => {
    const raiz = document.documentElement;

    //el index.css escucha estos atributos y escala el texto, cambia los colores o la fuente
    raiz.dataset.texto = preferencias.tamanoTexto;
    raiz.dataset.contraste = preferencias.altoContraste ? 'alto' : 'normal';
    raiz.dataset.fuente = preferencias.fuente;

    try {
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(preferencias));
    } catch {
      
    }
  }, [preferencias]);

  //avanza al siguienten nivel de texto 
  const alternarTamanoTexto = (): void =>
    setPreferencias((previas) => ({
      ...previas,
      tamanoTexto: CICLO_TEXTO[(CICLO_TEXTO.indexOf(previas.tamanoTexto) + 1) % CICLO_TEXTO.length],
    }));


  //invierte el estado del alto contraste
  const alternarContraste = (): void =>
    setPreferencias((previas) => ({ ...previas, altoContraste: !previas.altoContraste }));

  // HU-60: aplica las preferencias que el tutor ha guardado para el alumno.
  // La paleta «intensa» es el alto contraste de la app.
  const aplicarPreferencias = useCallback((p: AccessibilityPreferences): void => {
    setPreferencias({
      tamanoTexto: p.textSize,
      altoContraste: p.palette === 'intensa',
      fuente: p.font,
    });
  }, []);


  return (
    <ContextoAccesibilidad.Provider
      value={{ ...preferencias, alternarTamanoTexto, alternarContraste, aplicarPreferencias }}
    >
      {children}
    </ContextoAccesibilidad.Provider>
  );

  
}
