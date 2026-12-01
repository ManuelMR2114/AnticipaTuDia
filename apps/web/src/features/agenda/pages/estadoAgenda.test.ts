import { describe, expect, it } from 'vitest';
import {
  aplicarTareaGuardada,
  leerEstadoAgenda,
  rutaAgenda,
  rutaModificarTarea,
  rutaNuevaTarea,
  type TareaAgenda,
} from './estadoAgenda';

const base: TareaAgenda[] = [
  { id: 't-1', titulo: 'Preparar materiales', diaTiempo: 'Hoy - 09:00' },
  { id: 't-2', titulo: 'Desayuno', diaTiempo: 'Hoy - 10:30' },
];

describe('aplicarTareaGuardada', () => {
  it('una tarea nueva se añade al principio', () => {
    const nueva: TareaAgenda = { id: 't-9', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00' };

    expect(aplicarTareaGuardada(base, nueva).map((t) => t.id)).toEqual([
      't-9',
      't-1',
      't-2',
    ]);
  });

  it('una tarea modificada sustituye a la de su mismo id, sin duplicar', () => {
    const editada: TareaAgenda = { id: 't-2', titulo: 'Desayuno editado', diaTiempo: 'Hoy - 11:00' };

    const resultado = aplicarTareaGuardada(base, editada);

    expect(resultado).toHaveLength(2);
    expect(resultado[1]).toEqual(editada);
  });

  it('conserva las subtareas guardadas junto a la tarea', () => {
    const nueva: TareaAgenda = { id: 't-9', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00' };

    const resultado = aplicarTareaGuardada(base, nueva, [
      { id: 's-1', titulo: 'Ponerse el abrigo' },
    ]);

    expect(resultado[0].subtareas).toEqual([{ id: 's-1', titulo: 'Ponerse el abrigo' }]);
  });

  it('edge: sin tarea guardada devuelve la base tal cual', () => {
    expect(aplicarTareaGuardada(base, undefined)).toEqual(base);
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
      tareaGuardada: { id: 't-1', titulo: 'Paseo', diaTiempo: 'Hoy - 12:00' },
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
