import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthedRequest } from '../auth/guards/authed-request.js';
import { TasksController } from './tareas.controller.js';
import type { TasksService } from './tareas.service.js';

function controlador() {
    const agenda = vi.fn().mockResolvedValue([]);
    const service = { agenda } as unknown as TasksService;
    return { controller: new TasksController(service), agenda };
}

const reqDe = (user_role: AuthedRequest['user']['user_role']): AuthedRequest => ({
    user: { sub: 'user-1', user_role },
});

describe('TasksController.agenda (exigirAlumno)', () => {
    it('un profesional sin studentId recibe 400 claro, sin tocar el servicio', () => {
        const { controller, agenda } = controlador();
        expect(() => controller.agenda('token', reqDe('tutor'), {})).toThrow(BadRequestException);
        expect(agenda).not.toHaveBeenCalled();
    });

    it('un alumno no necesita studentId: ve su propia agenda', async () => {
        const { controller, agenda } = controlador();
        await controller.agenda('token', reqDe('student'), {});
        expect(agenda).toHaveBeenCalledWith('token', {});
    });

    it('un profesional con studentId delega en el servicio', async () => {
        const { controller, agenda } = controlador();
        const query = { studentId: 'alumno-1' };
        await controller.agenda('token', reqDe('family'), query);
        expect(agenda).toHaveBeenCalledWith('token', query);
    });
});
