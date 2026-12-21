import { ValidationPipe } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import { ROLES_KEY } from '../auth/guards/roles.decorator.js';
import { CreateTaskTemplateDto } from './create-template.dto.js';
import { TaskTemplatesController } from './plantillas.controller.js';
import { UpdateTaskTemplateDto } from './update-template.dto.js';

const PIC = '11111111-1111-4111-8111-111111111111';
// Misma configuración que main.ts
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const crear = (cuerpo: unknown) =>
    pipe.transform(cuerpo, { type: 'body', metatype: CreateTaskTemplateDto }) as Promise<CreateTaskTemplateDto>;
const modificar = (cuerpo: unknown) =>
    pipe.transform(cuerpo, { type: 'body', metatype: UpdateTaskTemplateDto }) as Promise<UpdateTaskTemplateDto>;

describe('CreateTaskTemplateDto', () => {
    it('acepta contenido con pasos (pictograma y enlace https con su tipo)', async () => {
        const steps = [
            { title: 'Poner pasta', pictogramId: PIC },
            { title: 'Mira', mediaUrl: 'https://ejemplo.org/foto.png', mediaType: 'image' },
        ];
        const dto = await crear({ title: 'Dientes', pictogramId: PIC, steps });
        expect(dto.steps).toEqual(steps);
    });

    it('rechaza fechas o alumno: una tarea guardada no los lleva', async () => {
        await expect(crear({ title: 'D', dueAt: '2026-12-21T10:00:00Z' })).rejects.toThrow();
        await expect(crear({ title: 'D', studentId: PIC })).rejects.toThrow();
    });

    it('valida los pasos igual que las tareas', async () => {
        await expect(crear({ title: '' })).rejects.toThrow();
        await expect(crear({ title: 'D', steps: [{ title: '' }] })).rejects.toThrow();
        await expect(crear({ title: 'D', steps: [{ title: 'P', mediaUrl: 'https://ejemplo.org/a.png' }] })).rejects.toThrow();
        await expect(crear({ title: 'D', steps: Array.from({ length: 31 }, () => ({ title: 'P' })) })).rejects.toThrow();
    });
});

describe('UpdateTaskTemplateDto', () => {
    it('distingue campo ausente de null', async () => {
        const dto = await modificar({ description: null, pictogramId: null });
        expect(dto).toEqual({ description: null, pictogramId: null });
    });

    it('rechaza título o pasos a null', async () => {
        await expect(modificar({ title: null })).rejects.toThrow();
        await expect(modificar({ steps: null })).rejects.toThrow();
    });
});

describe('TaskTemplatesController: roles', () => {
    it('solo los adultos que crean tareas (ni el alumno ni el administrador)', () => {
        const roles = new Reflector().get<string[]>(ROLES_KEY, TaskTemplatesController);
        expect(roles).toEqual(['tutor', 'teacher', 'specialist', 'family']);
    });
});
