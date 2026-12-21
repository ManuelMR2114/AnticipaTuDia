import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import type {
  AccessibilityPreferences,
  Font,
  Palette,
  SessionResponse,
  TextSize,
  UpdateAccessibilityPreferencesRequest,
} from '@agenda/shared';
import AvatarAlumno from '../../../components/ui/AvatarAlumno';
import { useMisAlumnos } from '../hooks/useMisAlumnos';
import { usePreferenciasAlumno } from '../hooks/usePreferenciasAlumno';

interface PerfilAlumnoProps {
  // Sesión del tutor
  sesion: SessionResponse;
}

interface Opcion<T extends string> {
  valor: T;
  etiqueta: string;
  muestra: ReactNode;
}

const TAMANOS: Opcion<TextSize>[] = [
  { valor: 'normal', etiqueta: 'Normal', muestra: <span className="text-[1.4rem] font-bold">aA</span> },
  { valor: 'grande', etiqueta: 'Grande', muestra: <span className="text-[1.8rem] font-bold">aA</span> },
  { valor: 'muy-grande', etiqueta: 'Muy grande', muestra: <span className="text-[2.2rem] font-bold">aA</span> },
];

const FUENTES: Opcion<Font>[] = [
  {
    valor: 'sansation',
    etiqueta: 'Sansation',
    muestra: <span className="font-[Sansation,sans-serif] text-[1.8rem] font-bold">aA</span>,
  },
  {
    valor: 'noto-sans-negrita',
    etiqueta: 'Noto Sans negrita',
    muestra: <span className="font-[Noto_Sans,sans-serif] text-[1.8rem] font-bold">aA</span>,
  },
  {
    valor: 'noto-sans',
    etiqueta: 'Noto Sans',
    muestra: <span className="font-[Noto_Sans,sans-serif] text-[1.8rem] font-normal">aA</span>,
  },
  {
    valor: 'opendyslexic',
    etiqueta: 'OpenDyslexic',
    muestra: <span className="font-[Opendyslexic,sans-serif] text-[1.8rem] font-normal">aA</span>,
  },
  {
    valor: 'lexend',
    etiqueta: 'Lexend',
    muestra: <span className="font-[Lexend,sans-serif] text-[1.8rem] font-normal">aA</span>,
  },
  {
    valor: 'atkinson-hyperlegible',
    etiqueta: 'Atkinson Hyperlegible',
    muestra: (
      <span className="font-['Atkinson_Hyperlegible',sans-serif] text-[1.8rem] font-normal">
        aA
      </span>
    ),
  },
  {
    valor: 'comic-sans',
    etiqueta: 'Comic Sans',
    muestra: (
      <span className="font-['Comic_Sans_MS','Comic_Sans',cursive] text-[1.8rem] font-normal">
        aA
      </span>
    ),
  },
  {
    valor: 'andika',
    etiqueta: 'Andika',
    muestra: (
      <span className="font-['Andika',sans-serif] text-[1.8rem] font-normal">
        aA
      </span>
    ),
  },
  {
    valor: 'nunito',
    etiqueta: 'Nunito',
    muestra: (
      <span className="font-['Nunito',sans-serif] text-[1.8rem] font-normal">
        aA
      </span>
    ),
  },
];

const FAMILIA_FUENTE: Record<Font, string> = {
  sansation: 'Sansation, sans-serif',
  'noto-sans-negrita': '"Noto Sans", sans-serif',
  'noto-sans': '"Noto Sans", sans-serif',
  opendyslexic: 'Opendyslexic, sans-serif',
  'atkinson-hyperlegible': '"Atkinson Hyperlegible", sans-serif',
  lexend: 'Lexend, sans-serif',
  'comic-sans': '"Comic Sans MS", "Comic Sans", cursive',
  andika: 'Andika, sans-serif',
  nunito: 'Nunito, sans-serif',
};

const PESO_FUENTE: Partial<Record<Font, number>> = {
  sansation: 700,
  'noto-sans-negrita': 700,
};

// factor de escala de cada tamaño; debe coincidir con --escala-texto de index.css
const ESCALA_TAMANO: Record<TextSize, number> = {
  normal: 1,
  grande: 1.15,
  'muy-grande': 1.3,
};

// Colores fijos (no variables del tema): cada muestra debe enseñar su paleta
// aunque el tutor tenga activado el alto contraste.
const muestraPaleta = (colores: string[], borde: string) => (
  <span className="flex gap-2">
    {colores.map((color) => (
      <span key={color} className={`size-9 rounded-[10px] ${borde}`} style={{ backgroundColor: color }} />
    ))}
  </span>
);

const PALETAS: Opcion<Palette>[] = [
  {
    valor: 'suave',
    etiqueta: 'Colores suaves',
    muestra: muestraPaleta(['#9bbad8', '#95c4b4', '#f3b18f'], 'border-[1.5px] border-[#1a1a1a]'),
  },
  {
    valor: 'intensa',
    etiqueta: 'Colores intensos',
    muestra: muestraPaleta(['#7fb0e0', '#6fd0b0', '#ff9d6e'], ''),
  },
];

interface GrupoOpcionesProps<T extends string> {
  titulo: string;
  nombre: string;
  opciones: Opcion<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  claseTarjeta: string;
}

function GrupoOpciones<T extends string>({
  titulo,
  nombre,
  opciones,
  valor,
  onCambiar,
  claseTarjeta,
}: GrupoOpcionesProps<T>) {
  return (
    <fieldset>
      <legend className="mb-3 text-tarjeta font-bold text-black">{titulo}</legend>
      <div className="flex flex-wrap gap-x-10 gap-y-4">
        {opciones.map((opcion) => (
          <label
            key={opcion.valor}
            title={opcion.etiqueta}
            className={`group relative flex cursor-pointer items-center justify-center rounded-2xl border border-borde text-black has-[:checked]:border-azul-oscuro has-[:checked]:ring-3 has-[:checked]:ring-azul-oscuro has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-6 has-[:focus-visible]:outline-azul-oscuro ${claseTarjeta}`}
          >
            <input
              type="radio"
              name={nombre}
              value={opcion.valor}
              checked={opcion.valor === valor}
              onChange={() => onCambiar(opcion.valor)}
              aria-label={opcion.etiqueta}
              className="sr-only"
            />
            <span aria-hidden="true">{opcion.muestra}</span>
            {/* Marca de selección: que no dependa solo del color del borde */}
            <span
              aria-hidden="true"
              className="absolute -top-3 -right-3 hidden size-7 items-center justify-center rounded-full bg-azul-oscuro text-white group-has-[:checked]:flex"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TarjetaMuestra({
  titulo,
  nombre,
  textSize,
  font,
  destacada = false,
}: {
  titulo: string;
  nombre?: string;
  textSize: TextSize;
  font: Font;
  destacada?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border bg-white p-4 ${
        destacada ? 'border-azul-oscuro ring-2 ring-azul-oscuro/25' : 'border-borde'
      }`}
    >
      <p className="mb-2 text-nav font-bold text-black">{titulo}</p>
      <div
        className="leading-snug text-black break-words"
        style={{
          fontSize: `${ESCALA_TAMANO[textSize]}rem`,
          fontFamily: FAMILIA_FUENTE[font],
          fontWeight: PESO_FUENTE[font] ?? 400,
        }}
      >
        <p>Así verá {nombre ?? 'el alumno'} sus tareas: «Lavarse los dientes».</p>
        <p className="mt-2 tracking-wide">ABCDEFGHIJKLMNOPQRSTUVWXYZ</p>
        <p className="tracking-wide">abcdefghijklmnopqrstuvwxyz</p>
        <p className="mt-1 tracking-wide">0123456789 · ¿¡?!.,:;()-</p>
      </div>
    </div>
  );
}

const claseError = 'rounded-xl border border-red-400 bg-red-100 p-3 font-medium text-red-700';

function Preferencias({
  token,
  estudianteId,
  nombre,
}: {
  token: string;
  estudianteId: string;
  nombre?: string;
}) {
  const { preferencias, errorCarga, errorGuardado, estado, guardar } = usePreferenciasAlumno(
    token,
    estudianteId,
  );
  const [borrador, setBorrador] = useState<AccessibilityPreferences | null>(null);

  useEffect(() => {
    if (preferencias) {
      setBorrador(preferencias);
    }
  }, [preferencias]);

  if (errorCarga) return <p role="alert" className={claseError}>{errorCarga}</p>;
  if (!preferencias || !borrador) {
    return <p role="status" className="text-subtitulo italic text-black">Cargando preferencias...</p>;
  }

  const hayCambios =
    borrador.textSize !== preferencias.textSize ||
    borrador.font !== preferencias.font ||
    borrador.palette !== preferencias.palette;

  const guardarCambios = () => {
    const parche: UpdateAccessibilityPreferencesRequest = {};
    if (borrador.textSize !== preferencias.textSize) parche.textSize = borrador.textSize;
    if (borrador.font !== preferencias.font) parche.font = borrador.font;
    if (borrador.palette !== preferencias.palette) parche.palette = borrador.palette;
    if (Object.keys(parche).length > 0) {
      guardar(parche);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_380px]">
      <div className="flex flex-col gap-8">
        <GrupoOpciones
          titulo="Tamaño de la letra"
          nombre="tamano-letra"
          opciones={TAMANOS}
          valor={borrador.textSize}
          onCambiar={(textSize) => setBorrador((prev) => prev && { ...prev, textSize })}
          claseTarjeta="size-20 bg-white"
        />

        <GrupoOpciones
          titulo="Tipo de letra"
          nombre="tipo-letra"
          opciones={FUENTES}
          valor={borrador.font}
          onCambiar={(font) => setBorrador((prev) => prev && { ...prev, font })}
          claseTarjeta="size-20 bg-white"
        />

        <GrupoOpciones
          titulo="Colores"
          nombre="colores"
          opciones={PALETAS}
          valor={borrador.palette}
          onCambiar={(palette) => setBorrador((prev) => prev && { ...prev, palette })}
          claseTarjeta="h-20 px-4"
        />

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={guardarCambios}
            disabled={!hayCambios || estado === 'guardando'}
            className="cursor-pointer rounded-xl bg-azul-oscuro px-6 py-3 text-nav font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            Guardar cambios
          </button>

          {hayCambios && (
            <button
              type="button"
              onClick={() => setBorrador(preferencias)}
              className="cursor-pointer rounded-xl border border-borde bg-white px-4 py-3 text-nav font-semibold text-black"
            >
              Descartar
            </button>
          )}
        </div>

        {errorGuardado && <p role="alert" className={claseError}>{errorGuardado}</p>}
        {/* Siempre montado para que los lectores de pantalla anuncien el cambio */}
        <p role="status" className="min-h-[1.5em] text-nav font-semibold text-azul-oscuro">
          {!errorGuardado && estado === 'guardando' && 'Guardando...'}
          {!errorGuardado && estado === 'guardado' && !hayCambios && 'Cambios guardados'}
        </p>
      </div>

      <aside aria-live="polite" className="flex flex-col gap-4 lg:sticky lg:top-6">
        <TarjetaMuestra
          titulo="Preferencias actuales"
          nombre={nombre}
          textSize={preferencias.textSize}
          font={preferencias.font}
        />

        <TarjetaMuestra
          titulo={hayCambios ? 'Vista previa (sin guardar)' : 'Vista previa'}
          nombre={nombre}
          textSize={borrador.textSize}
          font={borrador.font}
          destacada={hayCambios}
        />
      </aside>
    </div>
  );
}

/** HU-60: perfil de un alumno visto por su tutor, con sus preferencias de accesibilidad. */
export default function PerfilAlumno({ sesion }: PerfilAlumnoProps) {
  const { estudianteId = '' } = useParams();
  // El nombre sale de la lista del tutor, así también está al recargar la página
  const { alumnos } = useMisAlumnos(sesion);
  const nombre = alumnos.find((a) => a.studentId === estudianteId)?.fullName;

  return (
    <div>
      <Link
        to="/tutor/alumnos"
        className="anillo-foco mb-4 inline-block rounded text-nav font-semibold text-azul-oscuro underline"
      >
        Volver a mis alumnos
      </Link>
      <div className="flex items-center gap-[1.5vw]">
        {/* HU-67: avatar del alumno junto a su nombre */}
        {estudianteId && (
          <AvatarAlumno studentId={estudianteId} nombre={nombre ?? 'el alumno'} tamano="grande" decorativo />
        )}
        <h2 className="text-titulo leading-tight font-bold break-words text-black">
          {nombre ? `Perfil de ${nombre}` : 'Perfil del alumno'}
        </h2>
      </div>
      <h3 className="mb-[4vh] text-subtitulo italic text-black">Preferencias de accesibilidad</h3>

      <Preferencias key={estudianteId} token={sesion.accessToken} estudianteId={estudianteId} nombre={nombre} />
    </div>
  );
}