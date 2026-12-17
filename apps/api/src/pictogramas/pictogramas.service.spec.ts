import { PictogramsService } from './pictogramas.service.js';

function chain(result: { data: unknown; error: unknown }) {
  const query = {
    select: () => query,
    eq: () => query,
    order: () => Promise.resolve(result),
  };
  return query;
}

function serviceWith(data: unknown) {
  const supabaseService = {
    admin: { from: () => chain({ data, error: null }) },
  };
  return new PictogramsService(supabaseService as never, config);
}

const config = {
  getOrThrow: () => 'pepper-de-test-de-mas-de-32-caracteres',
} as never;

type Fila = {
  id: string;
  name: string;
  description: string;
  active: boolean;
  sort_order: number;
  arasaac_id: number | null;
};

const fila = (id: string): Fila => ({
  id,
  name: id,
  description: '',
  active: true,
  sort_order: 1,
  arasaac_id: null,
});

/** Cadena esperable como la de supabase-js: una promesa real con los métodos pegados. */
function cadenaEsperable(result: { data: unknown; error: unknown }) {
  const query = Object.assign(Promise.resolve(result), {
    select: () => query,
    eq: () => query,
    not: () => query,
    order: () => query,
  });
  return query;
}

function serviceForStudent(reales: Fila[], catalogo: Fila[]) {
  const supabaseService = {
    admin: {
      from: (tabla: string) =>
        tabla === 'pictogram_credentials'
          ? cadenaEsperable({
              data: reales.map((p) => ({ user_id: 'alumno-1', pictograms: p })),
              error: null,
            })
          : cadenaEsperable({ data: catalogo, error: null }),
    },
  };
  return new PictogramsService(supabaseService as never, config);
}

describe('PictogramsService', () => {
  it('mapea el catálogo con la URL de imagen de ARASAAC', async () => {
    const service = serviceWith([
      {
        id: 'pictograma-gato',
        name: 'Gato',
        description: '',
        active: true,
        sort_order: 1,
        arasaac_id: 7114,
      },
      {
        id: 'pictograma-sol',
        name: 'Sol',
        description: '',
        active: true,
        sort_order: 4,
        arasaac_id: null,
      },
    ]);

    await expect(service.findAll()).resolves.toEqual([
      {
        id: 'pictograma-gato',
        name: 'Gato',
        description: '',
        imageUrl:
          'https://static.arasaac.org/pictograms/7114/7114_500.png',
        sortOrder: 1,
      },
      {
        id: 'pictograma-sol',
        name: 'Sol',
        description: '',
        imageUrl: null,
        sortOrder: 4,
      },
    ]);
  });

  it('camufla los pictogramas del alumno con señuelos hasta 9', async () => {
    const reales = [fila('real-1'), fila('real-2'), fila('real-3')];
    const catalogo = Array.from({ length: 20 }, (_, i) => fila(`senuelo-${i}`));
    const service = serviceForStudent(reales, catalogo);

    const resultado = await service.findByStudent('alumno-1');
    const ids = resultado.map((p) => p.id);

    expect(ids).toHaveLength(9);
    expect(ids).toEqual(expect.arrayContaining(['real-1', 'real-2', 'real-3']));
    expect(new Set(ids).size).toBe(9);
  });

  // Si los señuelos cambiaran en cada petición, repetirla y quedarse con
  // los pictogramas que siempre aparecen revelaría la contraseña.
  it('los señuelos de un alumno son siempre los mismos', async () => {
    const reales = [fila('real-1'), fila('real-2'), fila('real-3')];
    const catalogo = Array.from({ length: 40 }, (_, i) => fila(`senuelo-${i}`));
    const service = serviceForStudent(reales, catalogo);

    const conjunto = async () =>
      (await service.findByStudent('alumno-1')).map((p) => p.id).sort();

    const primera = await conjunto();
    for (let i = 0; i < 5; i++) {
      expect(await conjunto()).toEqual(primera);
    }
  });

  it('devuelve menos de 9 si el catálogo no da para tantos señuelos', async () => {
    const reales = [fila('real-1'), fila('real-2'), fila('real-3')];
    const service = serviceForStudent(reales, [fila('senuelo-1')]);

    const resultado = await service.findByStudent('alumno-1');
    expect(resultado.map((p) => p.id)).toEqual(
      expect.arrayContaining(['real-1', 'real-2', 'real-3', 'senuelo-1']),
    );
    expect(resultado).toHaveLength(4);
  });

  it('devuelve lista vacía si el alumno no tiene pictogramas', async () => {
    const service = serviceForStudent([], [fila('senuelo-1'), fila('senuelo-2')]);
    await expect(service.findByStudent('alumno-1')).resolves.toEqual([]);
  });
});
