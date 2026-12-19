import { Icono, type IconoRefuerzo } from "./IconoRefuerzo";
// Este es el elemento reutilizable de refuerzo visual. Para modificarlo dependiendo de la variante si ayuda o felicitación.
export type VarianteMensajeRefuerzo = "felicitacion" | "ayuda";

export interface MensajeRefuerzoProps {
  variante: VarianteMensajeRefuerzo;
  titulo: string;
  descripcion: string;
  // Icono junto al título. Si no se indica, se usa el de la variante
  icono?: IconoRefuerzo;
  // Icono junto al texto del botón. Lo ponemos como opcional
  iconoBoton?: IconoRefuerzo;
  pictogramaSrc?: string;
  pictogramaAlt?: string;
  textoBoton?: string;
  onAccion?: () => void;
}

export function MensajeRefuerzo({
  variante,
  titulo,
  descripcion,
  icono,
  iconoBoton,
  pictogramaSrc,
  pictogramaAlt = "",
  textoBoton,
  onAccion,
}: MensajeRefuerzoProps) {

  let esFelicitacion;
  if (variante === "felicitacion") {
        esFelicitacion = true;
  } else {
        esFelicitacion = false;
  }

  // Le dice a las tecnologías de asistencia como lectores de pantalla como debe tratar el mensaje.
  // Si es una felicitación pues un aviso tranquilo y si necesita ayuda pues con una alerta.
  let rolAria;
  if (esFelicitacion) {
        rolAria = "status";
  } else {
        rolAria = "alert";
  }

  let estilosContenedor = "rounded-2xl border-2 p-4 flex items-center gap-4 shadow-sm bg-amber-50 border-amber-400 text-amber-950";

  if (esFelicitacion) {
    estilosContenedor = "rounded-2xl border-2 p-4 flex items-center gap-4 shadow-sm bg-emerald-50 border-emerald-400 text-emerald-950";
  }

  // Símbolo por defecto si no hay pictograma.
  let insigniaPorDefecto = "!";
  if (esFelicitacion) {
    insigniaPorDefecto = "★";
  }

  // Icono del título. Al felicitar sin icono se usa el tick.
  // En los mensajes de ayuda no se pone ninguno porque ya los representa el pictograma de ARASAAC
  let iconoTitulo: IconoRefuerzo | undefined = icono;
  if (!icono && esFelicitacion) {
    iconoTitulo = "tick";
  }

  // El icono va en verde fuerte al felicitar y en ámbar al ayudar, con contraste suficiente sobre el fondo claro
  let colorIcono = "text-amber-700";
  if (esFelicitacion) {
    colorIcono = "text-emerald-700";
  }

  return (
    <div
      role={rolAria}
      aria-live="polite"
      className={estilosContenedor}
    >
      {pictogramaSrc ? (
        <img
          src={pictogramaSrc}
          alt={pictogramaAlt}
          className="size-24 shrink-0 object-contain rounded-xl bg-white p-1 border border-black/10"
        />
      ) : (
        <div
          aria-hidden="true"
          className="w-12 h-12 shrink-0 rounded-full bg-white border border-black/15 flex items-center justify-center font-bold text-xl"
        >
          {insigniaPorDefecto}
        </div>
      )}

      <div className="flex-1 min-w-0 space-y-1">
        

        {/* título con su icono delante. */}
        <p className="flex items-center gap-2 text-xl font-bold leading-snug">
          {esFelicitacion ? (
            iconoTitulo ? <Icono icono={iconoTitulo} tamano="size-[1.3em]" className={colorIcono} /> : null
          ) : (
            <>
              <Icono icono="error" tamano="size-[1.3em]" className="text-red-700" />
              <span className="sr-only">Error:</span>
            </>
          )}
          <span>{titulo}</span>
        </p>
        <p className="leading-relaxed">{descripcion}</p>

        {onAccion && textoBoton ? (
          <div className="pt-2">
            <button
              type="button"
              onClick={onAccion}
              className="inline-flex items-center justify-center rounded-xl px-4 py-2 font-semibold bg-white border border-current hover:opacity-90 cursor-pointer"
            >
              {textoBoton}
              {iconoBoton ? <Icono icono={iconoBoton} tamano="size-[1.25em]" className="ml-2" /> : null}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}