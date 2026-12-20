import type { SubtaskMediaType } from '@agenda/shared';
import { enlaceYoutubeIncrustado } from './enlaceMultimedia';

interface MultimediaPasoProps {
  url: string;
  tipo: SubtaskMediaType;
  /** Título del paso, para el texto alternativo y el nombre del reproductor. */
  titulo: string;
}

const MARCO = 'rounded-2xl border-2 border-gray-800 bg-white shadow-xs shrink-0';

/** Foto, vídeo o audio de apoyo de un paso, a la altura del pictograma principal. */
export function MultimediaPaso({ url, tipo, titulo }: MultimediaPasoProps) {
  if (tipo === 'image') {
    return (
      <img
        src={url}
        alt={`Foto del paso: ${titulo}`}
        className={`h-pic-principal max-w-[min(26rem,45vw)] object-contain p-2 ${MARCO}`}
      />
    );
  }

  if (tipo === 'audio') {
    return (
      <audio
        controls
        preload="metadata"
        src={url}
        aria-label={`Audio del paso: ${titulo}`}
        className="w-[min(20rem,45vw)] shrink-0"
      />
    );
  }

  const youtube = enlaceYoutubeIncrustado(url);
  if (youtube) {
    return (
      <iframe
        src={youtube}
        title={`Vídeo del paso: ${titulo}`}
        allow="encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={`h-pic-principal aspect-video max-w-[45vw] ${MARCO}`}
      />
    );
  }

  return (
    <video
      controls
      preload="metadata"
      src={url}
      aria-label={`Vídeo del paso: ${titulo}`}
      className={`h-pic-principal aspect-video max-w-[45vw] bg-black ${MARCO}`}
    />
  );
}
