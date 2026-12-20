import { SUBTASK_MEDIA_TYPES, type SubtaskMediaType } from '@agenda/shared';
import { ETIQUETA_TIPO_MULTIMEDIA } from './enlaceMultimedia';

interface CamposMultimediaPasoProps {
  url: string;
  tipo: SubtaskMediaType | undefined;
  onCambiarUrl: (url: string) => void;
  onCambiarTipo: (tipo: SubtaskMediaType | undefined) => void;
  /** Solo lectura (vista de detalle): se muestran los valores sin poder cambiarlos. */
  deshabilitado?: boolean;
}

// Enlace opcional de un paso a una foto, un vídeo o un audio. En una sola fila para que
// la pantalla de la subtarea siga cabiendo sin scroll.
export function CamposMultimediaPaso({
  url,
  tipo,
  onCambiarUrl,
  onCambiarTipo,
  deshabilitado = false,
}: CamposMultimediaPasoProps) {
  return (
    <fieldset disabled={deshabilitado}>
      <legend className="block text-2xl font-bold text-gray-900 mb-2">
        Foto, vídeo o audio (opcional)
      </legend>
      <div className="flex items-center gap-3">
        <label htmlFor="tipo-multimedia-subtarea" className="sr-only">
          Tipo de contenido
        </label>
        <select
          id="tipo-multimedia-subtarea"
          value={tipo ?? ''}
          onChange={(e) => {
            const valor = e.target.value as SubtaskMediaType | '';
            onCambiarTipo(valor === '' ? undefined : valor);
            if (valor === '') onCambiarUrl('');
          }}
          className="shrink-0 rounded-2xl border-2 border-gray-800 bg-white px-3 py-3 text-xl text-gray-900 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4]"
        >
          <option value="">Sin contenido</option>
          {SUBTASK_MEDIA_TYPES.map((t) => (
            <option key={t} value={t}>
              {ETIQUETA_TIPO_MULTIMEDIA[t]}
            </option>
          ))}
        </select>

        <label htmlFor="enlace-multimedia-subtarea" className="sr-only">
          Enlace del contenido
        </label>
        <input
          id="enlace-multimedia-subtarea"
          type="url"
          inputMode="url"
          autoComplete="off"
          value={url}
          disabled={deshabilitado || !tipo}
          onChange={(e) => onCambiarUrl(e.target.value)}
          placeholder={tipo ? 'Pega el enlace (https://...)' : 'Elige primero el tipo'}
          className="min-w-0 flex-1 rounded-2xl border-2 border-gray-800 bg-white px-4 py-3 text-xl text-gray-900 focus:outline-none focus:ring-4 focus:ring-[#FBE7B4] disabled:bg-gray-100 disabled:text-gray-500"
        />
      </div>
    </fieldset>
  );
}
