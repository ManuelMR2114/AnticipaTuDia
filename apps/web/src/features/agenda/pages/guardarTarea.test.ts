import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionResponse } from '@agenda/shared';
import { guardarTarea } from './guardarTarea';
import { crearTarea, fijarSubtareas, modificarTarea } from '../../../lib/api/tasks';

vi.mock('../../../lib/api/tasks', () => ({
  crearTarea: vi.fn(),
  modificarTarea: vi.fn(),
  fijarSubtareas: vi.fn(),
}));

const ok = () => new Response('{}', { status: 200 });

function sesionDe(role: SessionResponse['user']['role']): SessionResponse {
  return { accessToken: 'tok', refreshToken: 'r', user: { id: 'yo', fullName: 'Yo', role } };
}

const datos = {
  titulo: '  Desayunar ',
  descripcion: '',
  pictogramaId: null,
  fecha: '2026-12-01',
  horaInicio: '09:00',
  horaFin: '10:30',
  subtareas: [{ id: 'local-1', titulo: 'Servir la leche' }],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(crearTarea).mockResolvedValue(ok());
  vi.mocked(modificarTarea).mockResolvedValue(ok());
  vi.mocked(fijarSubtareas).mockResolvedValue(ok());
});

describe('guardarTarea', () => {
  it('un profesional crea la tarea para el alumno de la agenda, con la hora en UTC', async () => {
    await expect(guardarTarea(sesionDe('tutor'), 'alumno-1', undefined, datos)).resolves.toBeNull();

    expect(crearTarea).toHaveBeenCalledWith('tok', {
      title: 'Desayunar',
      dueAt: '2026-12-01T08:00:00.000Z', // 09:00 en Madrid (TZ fijada en vitest)
      endsAt: '2026-12-01T09:30:00.000Z',
      subtasks: [{ title: 'Servir la leche' }],
      studentId: 'alumno-1',
    });
  });

  // Si el alumno mandara studentId, la API lo trataría como tarea asignada por un profesional.
  it('el alumno crea su tarea personal sin studentId', async () => {
    await guardarTarea(sesionDe('student'), 'yo', undefined, datos);

    expect(vi.mocked(crearTarea).mock.calls[0][1]).not.toHaveProperty('studentId');
  });

  it('al modificar solo sustituye los pasos si han cambiado', async () => {
    const original = {
      id: 't-1',
      titulo: 'Desayunar',
      diaTiempo: '',
      fechaIso: '2026-12-01',
      subtareas: [{ id: 's-1', titulo: 'Servir la leche' }],
    };

    await guardarTarea(sesionDe('tutor'), 'alumno-1', original, datos);
    expect(fijarSubtareas).not.toHaveBeenCalled();

    await guardarTarea(sesionDe('tutor'), 'alumno-1', original, {
      ...datos,
      subtareas: [...datos.subtareas, { id: 'local-2', titulo: 'Recoger la mesa' }],
    });
    expect(fijarSubtareas).toHaveBeenCalledWith('tok', 't-1', [
      { title: 'Servir la leche' },
      { title: 'Recoger la mesa' },
    ]);
  });

  it('al crear envía el pictograma de la tarea y el pictograma y la descripción de cada paso', async () => {
    await guardarTarea(sesionDe('tutor'), 'alumno-1', undefined, {
      ...datos,
      pictogramaId: 'pic-desayuno',
      subtareas: [
        { id: 'l-1', titulo: 'Servir la leche', descripcion: 'Con cuidado', pictogramaId: 'pic-leche' },
        { id: 'l-2', titulo: 'Recoger la mesa' },
      ],
    });

    expect(vi.mocked(crearTarea).mock.calls[0][1]).toMatchObject({
      pictogramId: 'pic-desayuno',
      subtasks: [
        { title: 'Servir la leche', description: 'Con cuidado', pictogramId: 'pic-leche' },
        { title: 'Recoger la mesa' },
      ],
    });
  });

  it('al modificar, cambiar solo el pictograma de un paso también se guarda', async () => {
    const original = {
      id: 't-1',
      titulo: 'Desayunar',
      diaTiempo: '',
      fechaIso: '2026-12-01',
      subtareas: [{ id: 's-1', titulo: 'Servir la leche', pictogramaId: 'pic-leche' }],
    };

    await guardarTarea(sesionDe('tutor'), 'alumno-1', original, {
      ...datos,
      subtareas: [{ id: 's-1', titulo: 'Servir la leche', pictogramaId: 'pic-pan' }],
    });

    expect(fijarSubtareas).toHaveBeenCalledWith('tok', 't-1', [
      { title: 'Servir la leche', pictogramId: 'pic-pan' },
    ]);
  });

  it('envía el enlace multimedia de un paso junto a su tipo, sin espacios', async () => {
    await guardarTarea(sesionDe('tutor'), 'alumno-1', undefined, {
      ...datos,
      subtareas: [
        {
          id: 'l-1',
          titulo: 'Lavarse las manos',
          multimediaUrl: '  https://youtu.be/abc12345 ',
          multimediaTipo: 'video' as const,
        },
        // Un enlace sin tipo no se envía (el formulario ya avisa antes de guardar)
        { id: 'l-2', titulo: 'Secarse', multimediaUrl: 'https://ejemplo.org/toalla.png' },
      ],
    });

    expect(vi.mocked(crearTarea).mock.calls[0][1].subtasks).toEqual([
      { title: 'Lavarse las manos', mediaUrl: 'https://youtu.be/abc12345', mediaType: 'video' },
      { title: 'Secarse' },
    ]);
  });

  it('al modificar, cambiar solo el enlace multimedia de un paso también se guarda', async () => {
    const original = {
      id: 't-1',
      titulo: 'Desayunar',
      diaTiempo: '',
      fechaIso: '2026-12-01',
      subtareas: [
        { id: 's-1', titulo: 'Servir la leche', multimediaUrl: 'https://a.org/1.png', multimediaTipo: 'image' as const },
      ],
    };

    await guardarTarea(sesionDe('tutor'), 'alumno-1', original, {
      ...datos,
      subtareas: [
        { id: 's-1', titulo: 'Servir la leche', multimediaUrl: 'https://a.org/2.png', multimediaTipo: 'image' as const },
      ],
    });

    expect(fijarSubtareas).toHaveBeenCalledWith('tok', 't-1', [
      { title: 'Servir la leche', mediaUrl: 'https://a.org/2.png', mediaType: 'image' },
    ]);
  });

  it('edge: devuelve el mensaje de la API cuando rechaza la tarea', async () => {
    vi.mocked(crearTarea).mockResolvedValue(
      new Response(JSON.stringify({ message: 'Solo un estudiante puede crear tareas personales' }), {
        status: 400,
      }),
    );

    await expect(guardarTarea(sesionDe('tutor'), 'alumno-1', undefined, datos)).resolves.toBe(
      'Solo un estudiante puede crear tareas personales',
    );
  });
});
