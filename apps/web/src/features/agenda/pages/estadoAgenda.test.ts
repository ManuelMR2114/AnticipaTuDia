import { describe, expect, it } from 'vitest';
import {
  filtrarTareasPorPeriodo,
  leerEstadoAgenda,
  aDueAt,
  tareaDesdeApi,
  validarTarea,
  rutaAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
  type TareaAgenda,
} from './estadoAgenda';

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
      createdBy: 'tutor-1',
      title: 'Desayunar',
      description: null,
      dueAt: '2026-12-01T09:00:00.000Z',
      endsAt: '2026-12-01T10:30:00.000Z',
      origin: 'assigned',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      pictogramId: 'pic-desayuno',
      subtasks: [
        {
          id: 's-1',
          position: 0,
          title: 'Servir la leche',
          description: 'Con cuidado',
          pictogramId: 'pic-leche',
          mediaUrl: 'https://youtu.be/leche123',
          mediaType: 'video',
          status: 'pending',
        },
      ],
    });

    expect(tarea.titulo).toBe('Desayunar');
    expect(tarea.fechaIso).toBe('2026-12-01');
    expect(tarea.diaTiempo).toBe('2026-12-01 · 10:00 - 11:30'); // hora de Madrid
    expect(tarea.pictogramaId).toBe('pic-desayuno');
    expect(tarea.subtareas).toEqual([
      {
        id: 's-1',
        titulo: 'Servir la leche',
        descripcion: 'Con cuidado',
        pictogramaId: 'pic-leche',
        multimediaUrl: 'https://youtu.be/leche123',
        multimediaTipo: 'video',
        estado: 'pending',
      },
    ]);
  });

  // vitest.config fija TZ=Europe/Madrid: la API manda UTC y la agenda pinta hora local.
  it('muestra la fecha y la hora en hora local, no en UTC', () => {
    const tarea = tareaDesdeApi({
      id: 't-3',
      studentId: 'alumno-1',
      createdBy: 'tutor-1',
      title: 'Tarde',
      description: null,
      dueAt: '2026-11-12T23:30:00Z', // 00:30 del día 13 en Madrid
      endsAt: null,
      origin: 'assigned',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      pictogramId: null,
      subtasks: [],
    });

    expect(tarea.fechaIso).toBe('2026-11-13');
    expect(tarea.diaTiempo).toBe('2026-11-13 · 00:30');
  });

  it('aDueAt es la operación inversa: hora local del formulario a UTC', () => {
    expect(aDueAt('2026-07-01', '09:00')).toBe('2026-07-01T07:00:00.000Z'); // verano, UTC+2
    expect(aDueAt('2026-12-01', '09:00')).toBe('2026-12-01T08:00:00.000Z'); // invierno, UTC+1
  });

  it('edge: sin fecha de entrega se ubica hoy para no desaparecer de la agenda', () => {
    const tarea = tareaDesdeApi(
      {
        id: 't-2',
        studentId: 'alumno-1',
        createdBy: 'alumno-1',
        title: 'Sin fecha',
        description: null,
        dueAt: null,
        endsAt: null,
        origin: 'personal',
        status: 'pending',
        startedAt: null,
        completedAt: null,
        pictogramId: null,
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
      tareaExistente: { id: 't-1', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00', fechaIso: '2026-12-01' },
      subtareasExistentes: [{ id: 's-1', titulo: 'Abrigo' }],
    });

    expect(estado.nombreAlumno).toBe('Leo');
    expect(estado.tareaExistente?.id).toBe('t-1');
    expect(estado.subtareasExistentes).toHaveLength(1);
  });

  it('edge: un estado que no es un objeto se trata como vacío', () => {
    expect(leerEstadoAgenda(null)).toEqual({});
    expect(leerEstadoAgenda('texto')).toEqual({});
    expect(leerEstadoAgenda(42)).toEqual({});
  });

  it('edge: una tareaExistente malformada se descarta en vez de romper la agenda', () => {
    const estado = leerEstadoAgenda({
      nombreAlumno: 'Leo',
      tareaExistente: { id: 't-1' },
      subtareasExistentes: [{ sinTitulo: true }, { id: 's-1', titulo: 'Abrigo' }],
    });

    expect(estado.tareaExistente).toBeUndefined();
    expect(estado.subtareasExistentes).toEqual([{ id: 's-1', titulo: 'Abrigo' }]);
    expect(estado.nombreAlumno).toBe('Leo');
  });
});
