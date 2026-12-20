// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MultimediaPaso } from './MultimediaPaso';

describe('MultimediaPaso', () => {
  it('una foto se muestra como imagen con texto alternativo', () => {
    render(<MultimediaPaso url="https://a.org/manos.png" tipo="image" titulo="Lavarse las manos" />);

    expect(screen.getByRole('img', { name: 'Foto del paso: Lavarse las manos' })).toHaveAttribute(
      'src',
      'https://a.org/manos.png',
    );
  });

  it('un vídeo de YouTube se incrusta con el reproductor sin cookies', () => {
    render(
      <MultimediaPaso url="https://youtu.be/dQw4w9WgXcQ" tipo="video" titulo="Lavarse las manos" />,
    );

    expect(screen.getByTitle('Vídeo del paso: Lavarse las manos')).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
    );
  });

  it('otro vídeo o un audio usan los reproductores del navegador con controles', () => {
    const { container, rerender } = render(
      <MultimediaPaso url="https://a.org/v.mp4" tipo="video" titulo="Paso" />,
    );
    expect(container.querySelector('video')).toHaveAttribute('controls');

    rerender(<MultimediaPaso url="https://a.org/a.mp3" tipo="audio" titulo="Paso" />);
    const audio = container.querySelector('audio');
    expect(audio).toHaveAttribute('src', 'https://a.org/a.mp3');
    expect(audio).toHaveAttribute('aria-label', 'Audio del paso: Paso');
  });
});
