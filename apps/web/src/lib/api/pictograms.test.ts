import { describe, expect, it } from 'vitest';
import type { Pictogram } from '../../../../../packages/shared/dist/pictograms';
import {
  filtrarPictogramas,
  normalizarTexto,
} from './pictograms';

describe('normalizarTexto', () => {
  it('convierte el texto a minúsculas', () => {
    expect(normalizarTexto('HOLA')).toBe('hola');
  });

  it('elimina los acentos', () => {
    expect(normalizarTexto('Árbol')).toBe('arbol');
    expect(normalizarTexto('Canción')).toBe('cancion');
    expect(normalizarTexto('Niño')).toBe('nino');
  });

  it('elimina los espacios al principio y al final', () => {
    expect(normalizarTexto('  Casa  ')).toBe('casa');
  });

  it('combina minúsculas, eliminación de acentos y espacios', () => {
    expect(normalizarTexto('  ÁRBOLES  ')).toBe('arboles');
  });

  it('devuelve una cadena vacía cuando recibe una cadena vacía', () => {
    expect(normalizarTexto('')).toBe('');
  });
});

describe('filtrarPictogramas', () => {
  const pictogramas: Pictogram[] = [
    {
      id: '1',
      name: 'Árbol',
      description: 'Un árbol',
      imageUrl: 'https://ejemplo.com/arbol.png',
      sortOrder: 1,
    },
    {
      id: '2',
      name: 'Casa',
      description: 'Una casa',
      imageUrl: 'https://ejemplo.com/casa.png',
      sortOrder: 2,
    },
    {
      id: '3',
      name: 'Coche',
      description: 'Un coche',
      imageUrl: 'https://ejemplo.com/coche.png',
      sortOrder: 3,
    },
    {
      id: '4',
      name: 'Niño',
      description: 'Un niño',
      imageUrl: 'https://ejemplo.com/nino.png',
      sortOrder: 4,
    },
  ];

  it('devuelve todos los pictogramas cuando la consulta está vacía', () => {
    expect(filtrarPictogramas(pictogramas, '')).toEqual(pictogramas);
  });

  it('devuelve todos los pictogramas cuando la consulta solo contiene espacios', () => {
    expect(filtrarPictogramas(pictogramas, '   ')).toEqual(pictogramas);
  });

  it('encuentra una coincidencia exacta', () => {
    expect(filtrarPictogramas(pictogramas, 'Casa')).toEqual([
      pictogramas[1],
    ]);
  });

  it('ignora mayúsculas y minúsculas', () => {
    expect(filtrarPictogramas(pictogramas, 'CASA')).toEqual([
      pictogramas[1],
    ]);
  });

  it('ignora los acentos', () => {
    expect(filtrarPictogramas(pictogramas, 'arbol')).toEqual([
      pictogramas[0],
    ]);
  });

  it('permite buscar sin acento un pictograma cuyo nombre tiene acento', () => {
    expect(filtrarPictogramas(pictogramas, 'nino')).toEqual([
      pictogramas[3],
    ]);
  });

  it('encuentra coincidencias parciales', () => {
    expect(filtrarPictogramas(pictogramas, 'coc')).toEqual([
      pictogramas[2],
    ]);
  });

  it('devuelve varios resultados cuando la consulta coincide con varios pictogramas', () => {
    const datos: Pictogram[] = [
      ...pictogramas,
      {
        id: '5',
        name: 'Coche de carreras',
        description: 'Un coche de carreras',
        imageUrl: 'https://ejemplo.com/coche-carreras.png',
        sortOrder: 5,
      },
    ];

    expect(filtrarPictogramas(datos, 'coche')).toEqual([
      pictogramas[2],
      datos[4],
    ]);
  });

  it('devuelve un array vacío cuando no encuentra coincidencias', () => {
    expect(filtrarPictogramas(pictogramas, 'avion')).toEqual([]);
  });

  it('no modifica el array original', () => {
    const original = [...pictogramas];

    filtrarPictogramas(pictogramas, 'casa');

    expect(pictogramas).toEqual(original);
  });
});