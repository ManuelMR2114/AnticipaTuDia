export type VarianteMensajeRefuerzo = "felicitacion" | "ayuda";

export interface MensajeRefuerzoProps {
  variante: VarianteMensajeRefuerzo;
  titulo: string;
  descripcion: string;
  pictogramaSrc?: string;
  pictogramaAlt?: string;
  textoBoton?: string;
  onAccion?: () => void;
}

export function MensajeRefuerzo({
  variante,
  titulo,
  descripcion,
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

  let insigniaPorDefecto = "!";
  if (esFelicitacion) {
    insigniaPorDefecto = "★";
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
          className="w-16 h-16 shrink-0 object-contain rounded-xl bg-white p-1 border border-black/10"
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
        <p className="font-bold leading-snug">{titulo}</p>
        <p className="leading-relaxed">{descripcion}</p>

        {onAccion && textoBoton ? (
          <div className="pt-2">
            <button
              type="button"
              onClick={onAccion}
              className="inline-flex items-center justify-center rounded-xl px-4 py-2 font-semibold bg-white border border-current hover:opacity-90 cursor-pointer"
            >
              {textoBoton}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}