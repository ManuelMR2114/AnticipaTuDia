import { describe, expect, it } from 'vitest';
import { enlaceYoutubeIncrustado, validarMultimedia } from './enlaceMultimedia';

describe('validarMultimedia', () => {
  it('sin enlace no hay nada que validar', () => {
    expect(validarMultimedia(undefined, undefined)).toBeNull();
    expect(validarMultimedia('   ', 'image')).toBeNull();
  });

  it('acepta un enlace https con su tipo', () => {
    expect(validarMultimedia('https://ejemplo.org/foto.png', 'image')).toBeNull();
  });

  it('edge: pide el tipo, https y un enlace bien formado', () => {
    expect(validarMultimedia('https://ejemplo.org/foto.png', undefined)).toMatch(/foto, un vídeo o un audio/);
    expect(validarMultimedia('http://ejemplo.org/foto.png', 'image')).toMatch(/https/);
    expect(validarMultimedia('ejemplo.org/foto.png', 'image')).toMatch(/no es válido/);
    expect(validarMultimedia(`https://a.org/${'x'.repeat(2100)}`, 'image')).toMatch(/largo/);
  });

  it('edge: rechaza lo que la API rechazaría (servidor sin dominio completo; una IP sí vale)', () => {
    expect(validarMultimedia('https://miservidor/foto.jpg', 'image')).toMatch(/no es válido/);
    expect(validarMultimedia('https://localhost/foto.jpg', 'image')).toMatch(/no es válido/);
    expect(validarMultimedia('https://192.168.1.10/foto.jpg', 'image')).toBeNull();
    expect(validarMultimedia('https://www.youtube.com/watch?v=abc', 'video')).toBeNull();
  });
});

describe('enlaceYoutubeIncrustado', () => {
  it('convierte los formatos habituales de YouTube al reproductor sin cookies', () => {
    const esperado = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';
    expect(enlaceYoutubeIncrustado('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10')).toBe(esperado);
    expect(enlaceYoutubeIncrustado('https://youtu.be/dQw4w9WgXcQ')).toBe(esperado);
    expect(enlaceYoutubeIncrustado('https://m.youtube.com/shorts/dQw4w9WgXcQ')).toBe(esperado);
  });

  it('edge: otros enlaces o ids raros no se incrustan', () => {
    expect(enlaceYoutubeIncrustado('https://ejemplo.org/video.mp4')).toBeNull();
    expect(enlaceYoutubeIncrustado('https://www.youtube.com/watch')).toBeNull();
    expect(enlaceYoutubeIncrustado('https://youtu.be/<script>')).toBeNull();
    expect(enlaceYoutubeIncrustado('no es un enlace')).toBeNull();
  });
});
