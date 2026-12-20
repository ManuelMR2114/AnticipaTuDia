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

    it('acepta un enlace https con su tipo (foto, vídeo o audio)', async () => {
        const subtasks = [
            { title: 'Mira la foto', mediaUrl: 'https://ejemplo.org/foto.png', mediaType: 'image' },
            { title: 'Escucha', mediaUrl: 'https://ejemplo.org/cancion.mp3', mediaType: 'audio' },
        ];
        const dto = await validar({ title: 'D', subtasks });
        expect(dto.subtasks).toEqual(subtasks);
    });

    it('rechaza enlaces sin https, tipos desconocidos y enlace o tipo sueltos', async () => {
        const paso = (extra: object) => validar({ title: 'D', subtasks: [{ title: 'Paso', ...extra }] });

        await expect(paso({ mediaUrl: 'http://ejemplo.org/a.png', mediaType: 'image' })).rejects.toThrow();
        await expect(paso({ mediaUrl: 'javascript:alert(1)', mediaType: 'image' })).rejects.toThrow();
        await expect(paso({ mediaUrl: 'https://ejemplo.org/a.pdf', mediaType: 'pdf' })).rejects.toThrow();
        await expect(paso({ mediaUrl: 'https://ejemplo.org/a.png' })).rejects.toThrow();
        await expect(paso({ mediaType: 'video' })).rejects.toThrow();
    });
});
