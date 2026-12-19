import { ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { CreateTaskDto } from './create-task.dto.js';

const PIC = '11111111-1111-4111-8111-111111111111';
// Misma configuración que main.ts
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const validar = (cuerpo: unknown) =>
    pipe.transform(cuerpo, { type: 'body', metatype: CreateTaskDto }) as Promise<CreateTaskDto>;

describe('CreateTaskDto: subtareas', () => {
    it('conserva el pictograma y la descripción de cada paso', async () => {
        const subtasks = [{ title: 'Abrir el libro', description: 'El azul', pictogramId: PIC }, { title: 'Leer' }];
        const dto = await validar({ title: 'Deberes', pictogramId: PIC, subtasks });
        expect(dto.pictogramId).toBe(PIC);
        expect(dto.subtasks).toEqual(subtasks);
    });

    it('rechaza pictogramas que no son UUID, pasos sin título y textos sueltos', async () => {
        await expect(validar({ title: 'D', subtasks: [{ title: 'Leer', pictogramId: 'x' }] })).rejects.toThrow();
        await expect(validar({ title: 'D', subtasks: [{ title: '' }] })).rejects.toThrow();
        await expect(validar({ title: 'D', subtasks: ['Leer'] })).rejects.toThrow();
    });
});
