// @vitest-environment jsdom

/// <reference types="node" />
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AvatarAlumno from './AvatarAlumno';
import { ANIMALES_AVATAR, FONDOS_AVATAR, avatarDeAlumno } from './calculoAvatar';

const UUID_A = '3f6c2a1e-8b4d-4c7a-9e21-5d0b7f3a9c10';
const UUID_B = 'a91d4e77-2c3b-4f60-8a1e-0b6c9d2e4f88';

describe('avatarDeAlumno', () => {
  it('el mismo alumno tiene siempre el mismo avatar', () => {
    expect(avatarDeAlumno(UUID_A)).toEqual(avatarDeAlumno(UUID_A));
  });

  it('reparte animales y colores: 100 alumnos no caen todos en el mismo', () => {
    const avatares = Array.from({ length: 100 }, (_, i) =>
      avatarDeAlumno(`00000000-0000-4000-8000-${String(i).padStart(12, '0')}`),
    );
    expect(new Set(avatares.map((a) => a.animal)).size).toBeGreaterThan(ANIMALES_AVATAR.length / 2);
    expect(new Set(avatares.map((a) => a.fondo)).size).toBe(FONDOS_AVATAR.length);
  });

  it('edge: con un id vacío sigue devolviendo un avatar válido', () => {
    const avatar = avatarDeAlumno('');
    expect(avatar.src).toMatch(/^\/avatares\/\d+\.png$/);
    expect(FONDOS_AVATAR).toContain(avatar.fondo);
  });

  it('cada animal tiene su PNG en public/avatares (funciona sin conexión)', () => {
    const publico = resolve(__dirname, '../../../public');
    for (const animal of ANIMALES_AVATAR) {
      expect(existsSync(resolve(publico, `avatares/${animal.arasaacId}.png`)), animal.nombre).toBe(
        true,
      );
    }
  });
});

describe('AvatarAlumno', () => {
  it('sin el nombre al lado se anuncia como «Avatar de <nombre>»', () => {
    render(<AvatarAlumno studentId={UUID_A} nombre="Leo" />);

    expect(screen.getByRole('img', { name: 'Avatar de Leo' })).toHaveAttribute(
      'src',
      avatarDeAlumno(UUID_A).src,
    );
  });

  it('decorativo: la imagen no se anuncia para no repetir el nombre', () => {
    const { container } = render(<AvatarAlumno studentId={UUID_B} nombre="Ana" decorativo />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('usa el color de fondo calculado para ese alumno', () => {
    const { container } = render(<AvatarAlumno studentId={UUID_B} nombre="Ana" />);

    expect(container.firstElementChild).toHaveClass(avatarDeAlumno(UUID_B).fondo);
  });
});
