import { describe, expect, it } from 'vitest';
import {
  aplicarTareaGuardada,
  filtrarTareasPorPeriodo,
  leerEstadoAgenda,
  tareaDesdeApi,
  validarTarea,
  rutaAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
  type TareaAgenda,
} from './estadoAgenda';

const base: TareaAgenda[] = [
  { id: 't-1', titulo: 'Preparar materiales', diaTiempo: 'Hoy - 09:00', fechaIso: '2026-12-01' },
  { id: 't-2', titulo: 'Desayuno', diaTiempo: 'Hoy - 10:30', fechaIso: '2026-12-01' },
];

describe('aplicarTareaGuardada', () => {
  it('una tarea nueva se añade al principio', () => {
    const nueva: TareaAgenda = { id: 't-9', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00', fechaIso: '2026-12-01' };

    expect(aplicarTareaGuardada(base, nueva).map((t) => t.id)).toEqual([
      't-9',
      't-1',
      't-2',
    ]);
  });

  it('una tarea modificada sustituye a la de su mismo id, sin duplicar', () => {
    const editada: TareaAgenda = { id: 't-2', titulo: 'Desayuno editado', diaTiempo: 'Hoy - 11:00', fechaIso: '2026-12-01' };

    const resultado = aplicarTareaGuardada(base, editada);

    expect(resultado).toHaveLength(2);
    expect(resultado[1]).toEqual(editada);
  });

  it('conserva las subtareas guardadas junto a la tarea', () => {
    const nueva: TareaAgenda = { id: 't-9', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00', fechaIso: '2026-12-01' };

    const resultado = aplicarTareaGuardada(base, nueva, [
      { id: 's-1', titulo: 'Ponerse el abrigo' },
    ]);

    expect(resultado[0].subtareas).toEqual([{ id: 's-1', titulo: 'Ponerse el abrigo' }]);
  });

  it('edge: sin tarea guardada devuelve la base tal cual', () => {
    expect(aplicarTareaGuardada(base, undefined)).toEqual(base);
  });
});

describe('filtrarTareasPorPeriodo', () => {
  // Martes 2026-12-01 como "hoy" de referencia.
  const hoy = new Date(2026, 11, 1);
  const tareas: TareaAgenda[] = [
    { id: 'hoy', titulo: 'Hoy', diaTiempo: 'Hoy - 09:00', fechaIso: '2026-12-01' },
    { id: 'semana', titulo: 'Esta semana', diaTiempo: '2026-12-04 - 09:00', fechaIso: '2026-12-04' },
    { id: 'domingo', titulo: 'Domingo', diaTiempo: '2026-12-06 - 09:00', fechaIso: '2026-12-06' },
    { id: 'mes', titulo: 'Este mes', diaTiempo: '2026-12-20 - 09:00', fechaIso: '2026-12-20' },
    { id: 'otro-mes', titulo: 'Enero', diaTiempo: '2027-01-05 - 09:00', fechaIso: '2027-01-05' },
  ];

  it('hoy solo deja las de hoy', () => {
    expect(filtrarTareasPorPeriodo(tareas, 'hoy', hoy).map((t) => t.id)).toEqual(['hoy']);
  });

  it('semana deja lunes a domingo de la semana de hoy', () => {
    expect(filtrarTareasPorPeriodo(tareas, 'semana', hoy).map((t) => t.id)).toEqual([
      'hoy',
      'semana',
      'domingo',
    ]);
  });

  it('mes deja las del mismo mes y año', () => {
    expect(filtrarTareasPorPeriodo(tareas, 'mes', hoy).map((t) => t.id)).toEqual([
      'hoy',
      'semana',
      'domingo',
      'mes',
    ]);
  });

  it('con día elegido deja solo ese día, aunque el periodo sea mes', () => {
    expect(
      filtrarTareasPorPeriodo(tareas, 'mes', hoy, '2026-12-20').map((t) => t.id),
    ).toEqual(['mes']);
  });

  it('edge: el domingo pertenece a la semana que empieza el lunes anterior', () => {
    const domingo = new Date(2026, 11, 6);
    expect(filtrarTareasPorPeriodo(tareas, 'semana', domingo).map((t) => t.id)).toEqual([
      'hoy',
      'semana',
      'domingo',
    ]);
  });

  it('edge: sin tareas devuelve una lista vacía', () => {
    expect(filtrarTareasPorPeriodo([], 'hoy', hoy)).toEqual([]);
  });
});

describe('validarTarea', () => {
  const hoyIso = '2026-12-01';
  const valida = { titulo: 'Paseo', fecha: '2026-12-01', horaInicio: '09:00', horaFin: '10:00' };

  it('acepta una tarea bien formada', () => {
    expect(validarTarea(valida, hoyIso)).toBeNull();
  });

  it('rechaza título vacío, fecha vacía y fecha en pasado', () => {
    expect(validarTarea({ ...valida, titulo: '  ' }, hoyIso)).toMatch(/nombre/);
    expect(validarTarea({ ...valida, fecha: '' }, hoyIso)).toMatch(/fecha/);
    expect(validarTarea({ ...valida, fecha: '2026-11-30' }, hoyIso)).toMatch(/anterior/);
  });

  it('edge: rechaza hora de inicio igual o posterior a la de fin', () => {
    expect(validarTarea({ ...valida, horaInicio: '10:00', horaFin: '10:00' }, hoyIso)).toMatch(
      /posterior/,
    );
    expect(validarTarea({ ...valida, horaInicio: '11:00', horaFin: '10:00' }, hoyIso)).toMatch(
      /posterior/,
    );
  });

  it('edge: hoy con horas válidas no se considera pasado', () => {
    expect(validarTarea({ ...valida, fecha: hoyIso, horaInicio: '23:00', horaFin: '23:30' }, hoyIso)).toBeNull();
  });
});

describe('tareaDesdeApi', () => {
  it('mapea una Task de la API a TareaAgenda con su fecha', () => {
    const tarea = tareaDesdeApi({
      id: 't-1',
      studentId: 'alumno-1',
      title: 'Desayunar',
      description: null,
      dueAt: '2026-12-01T09:00:00.000Z',
      origin: 'assigned',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      subtasks: [{ id: 's-1', position: 0, title: 'Servir la leche', status: 'pending' }],
    });

    expect(tarea.titulo).toBe('Desayunar');
    expect(tarea.fechaIso).toBe('2026-12-01');
    expect(tarea.subtareas).toEqual([{ id: 's-1', titulo: 'Servir la leche' }]);
  });

  it('edge: sin fecha de entrega se ubica hoy para no desaparecer de la agenda', () => {
    const tarea = tareaDesdeApi(
      {
        id: 't-2',
        studentId: 'alumno-1',
        title: 'Sin fecha',
        description: null,
        dueAt: null,
        origin: 'personal',
        status: 'pending',
        startedAt: null,
        completedAt: null,
        subtasks: [],
      },
      new Date(2026, 11, 3),
    );

    expect(tarea.fechaIso).toBe('2026-12-03');
  });
});

describe('rutas de la agenda', () => {
  it('apuntan a las rutas registradas en el router', () => {
    expect(rutaAgenda('alumno-1')).toBe('/agenda/alumno-1');
    expect(rutaNuevaTarea('alumno-1')).toBe('/agenda/alumno-1/nueva');
    expect(rutaModificarTarea('alumno-1')).toBe('/agenda/alumno-1/modificar-tarea');
  });

  it('edge: ninguna ruta usa la grafía fantasma nueva-tarea', () => {
    expect(rutaNuevaTarea('alumno-1')).not.toContain('nueva-tarea');
  });
});

describe('leerEstadoAgenda', () => {
  it('acepta un estado bien formado', () => {
    const estado = leerEstadoAgenda({
      nombreAlumno: 'Leo',
      tareaGuardada: { id: 't-1', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00', fechaIso: '2026-12-01' },
      subtareasGuardadas: [{ id: 's-1', titulo: 'Abrigo' }],
    });

    expect(estado.nombreAlumno).toBe('Leo');
    expect(estado.tareaGuardada?.id).toBe('t-1');
    expect(estado.subtareasGuardadas).toHaveLength(1);
  });

  it('edge: un estado que no es un objeto se trata como vacío', () => {
    expect(leerEstadoAgenda(null)).toEqual({});
    expect(leerEstadoAgenda('texto')).toEqual({});
    expect(leerEstadoAgenda(42)).toEqual({});
  });

  it('edge: una tareaGuardada malformada se descarta en vez de romper la agenda', () => {
    const estado = leerEstadoAgenda({
      nombreAlumno: 'Leo',
      tareaGuardada: { id: 't-1' },
      subtareasGuardadas: [{ sinTitulo: true }, { id: 's-1', titulo: 'Abrigo' }],
    });

    expect(estado.tareaGuardada).toBeUndefined();
    expect(estado.subtareasGuardadas).toEqual([{ id: 's-1', titulo: 'Abrigo' }]);
    expect(estado.nombreAlumno).toBe('Leo');
  });
});
