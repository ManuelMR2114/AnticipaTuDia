import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { SupabaseService } from '../supabase/supabase.service.js';
import { TaskTemplatesService } from './plantillas.service.js';

const TOKEN = 'token-del-usuario';
const ID = '11111111-1111-4111-8111-111111111111';
const PIC = '22222222-2222-4222-8222-222222222222';
const VIDEO = 'https://www.youtube.com/watch?v=abc123';

// Una tarea guardada tal como la devuelve Supabase (snake_case)
const FILA = {
    id: ID,
    title: 'Lavarse los dientes',
    description: null,
    pictogram_id: PIC,
    steps: [
        { title: 'Poner pasta', description: null, pictogram_id: PIC, media_url: null, media_type: null },
        { title: 'Cepillar', description: 'Dos minutos', pictogram_id: null, media_url: VIDEO, media_type: 'video' },
    ],
    created_at: '2026-12-21T10:00:00+00:00',
    updated_at: '2026-12-21T11:00:00+00:00',
};

/**
 * Cliente de Supabase simulado. Cada método encadena y la consulta es "thenable",
 * como la de supabase-js: el await de cualquier cadena devuelve `resultado`.
 */
function preparar(
    resultado: { data: unknown; error?: { code: string; message: string } | null },
    pictogramasExistentes: string[] = [PIC],
) {
    const consulta: Record<string, ReturnType<typeof vi.fn>> & { then?: unknown } = {};
    for (const metodo of ['select', 'order', 'eq', 'insert', 'update', 'delete', 'maybeSingle', 'single']) {
        consulta[metodo] = vi.fn(() => consulta);
    }
    // A propósito: la consulta de supabase-js también es thenable (se resuelve con await).
    // oxlint-disable-next-line unicorn/no-thenable
    consulta.then = (resolver: (valor: unknown) => unknown) =>
        Promise.resolve({ data: resultado.data, error: resultado.error ?? null }).then(resolver);
    const from = vi.fn(() => consulta);
    const crearCliente = vi.fn(() => ({ from }));
    // Catálogo de pictogramas (cliente admin): responde con los ids que existen
    const enCatalogo = vi.fn(async (_columna: string, ids: string[]) => ({
        data: ids.filter((id) => pictogramasExistentes.includes(id)).map((id) => ({ id })),
        error: null,
    }));
    const admin = { from: vi.fn(() => ({ select: vi.fn(() => ({ in: enCatalogo })) })) };
    const servicio = new TaskTemplatesService({ createUserClient: crearCliente, admin } as unknown as SupabaseService);
    return { servicio, consulta, from, crearCliente, enCatalogo };
}

describe('TaskTemplatesService', () => {
    it('list: usa el token del usuario y convierte a camelCase, también los pasos', async () => {
        const { servicio, from, crearCliente, consulta } = preparar({ data: [FILA] });

        const lista = await servicio.list(TOKEN);

        expect(crearCliente).toHaveBeenCalledWith(TOKEN);
        expect(from).toHaveBeenCalledWith('task_templates');
        expect(consulta.order).toHaveBeenCalledWith('updated_at', { ascending: false });
        expect(lista).toEqual([
            {
                id: ID,
                title: 'Lavarse los dientes',
                description: null,
                pictogramId: PIC,
                steps: [
                    { title: 'Poner pasta', pictogramId: PIC },
                    { title: 'Cepillar', description: 'Dos minutos', mediaUrl: VIDEO, mediaType: 'video' },
                ],
                createdAt: '2026-12-21T10:00:00+00:00',
                updatedAt: '2026-12-21T11:00:00+00:00',
            },
        ]);
    });

    it('los pasos devueltos se pueden reenviar tal cual a POST /tasks (sin nulls ni enlace suelto)', async () => {
        const conEnlaceSuelto = {
            ...FILA,
            steps: [{ title: 'Paso', description: null, pictogram_id: null, media_url: VIDEO, media_type: null }],
        };
        const { servicio } = preparar({ data: conEnlaceSuelto });

        const plantilla = await servicio.findOne(TOKEN, ID);

        expect(plantilla.steps).toEqual([{ title: 'Paso' }]);
    });

    it('create: guarda los pasos en el formato de create_task y no envía created_by (lo pone la BD)', async () => {
        const { servicio, consulta } = preparar({ data: FILA });

        await servicio.create(TOKEN, {
            title: '  Lavarse los dientes  ',
            description: '   ',
            pictogramId: PIC,
            steps: [
                { title: 'Poner pasta', pictogramId: PIC },
                { title: 'Cepillar', description: 'Dos minutos', mediaUrl: VIDEO, mediaType: 'video' },
            ],
        });

        expect(consulta.insert).toHaveBeenCalledWith({
            title: 'Lavarse los dientes',
            description: null,
            pictogram_id: PIC,
            steps: [
                { title: 'Poner pasta', description: null, pictogram_id: PIC, media_url: null, media_type: null },
                { title: 'Cepillar', description: 'Dos minutos', pictogram_id: null, media_url: VIDEO, media_type: 'video' },
            ],
        });
    });

    it('update: solo envía las claves recibidas y null borra', async () => {
        const { servicio, consulta } = preparar({ data: FILA });

        await servicio.update(TOKEN, ID, { description: null, pictogramId: null });

        expect(consulta.update).toHaveBeenCalledWith({ description: null, pictogram_id: null });
        expect(consulta.eq).toHaveBeenCalledWith('id', ID);
    });

    it('update: steps sustituye la lista completa ([] la vacía)', async () => {
        const { servicio, consulta } = preparar({ data: FILA });

        await servicio.update(TOKEN, ID, { steps: [] });

        expect(consulta.update).toHaveBeenCalledWith({ steps: [] });
    });

    it('update sin campos: 400 sin llamar a la base de datos', async () => {
        const { servicio, from } = preparar({ data: FILA });

        await expect(servicio.update(TOKEN, ID, {})).rejects.toBeInstanceOf(BadRequestException);
        expect(from).not.toHaveBeenCalled();
    });

    it('edge: una tarea guardada de otro adulto (la RLS la oculta) da 404 al leerla, cambiarla o borrarla', async () => {
        await expect(preparar({ data: null }).servicio.findOne(TOKEN, ID)).rejects.toBeInstanceOf(NotFoundException);
        await expect(preparar({ data: null }).servicio.update(TOKEN, ID, { title: 'X' })).rejects.toBeInstanceOf(
            NotFoundException,
        );
        await expect(preparar({ data: [] }).servicio.remove(TOKEN, ID)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('remove: borra por id y no falla si la fila existía', async () => {
        const { servicio, consulta } = preparar({ data: [{ id: ID }] });

        await expect(servicio.remove(TOKEN, ID)).resolves.toBeUndefined();
        expect(consulta.delete).toHaveBeenCalled();
        expect(consulta.eq).toHaveBeenCalledWith('id', ID);
    });

    it('un pictograma que no existe (FK) llega como 400, no como 500', async () => {
        const { servicio } = preparar({ data: null, error: { code: '23503', message: 'violates foreign key' } });

        await expect(servicio.create(TOKEN, { title: 'X', pictogramId: PIC })).rejects.toBeInstanceOf(
            BadRequestException,
        );
    });

    it('edge: un pictograma de un paso que ya no existe se quita al leer la tarea guardada', async () => {
        const { servicio, enCatalogo } = preparar({ data: [FILA] }, []);

        const [plantilla] = await servicio.list(TOKEN);

        expect(enCatalogo).toHaveBeenCalledWith('id', [PIC]);
        expect(plantilla.steps[0]).toEqual({ title: 'Poner pasta' });
        // El de la tarea tiene clave foránea (on delete set null): no se toca
        expect(plantilla.pictogramId).toBe(PIC);
    });

    it('edge: sin pictogramas en los pasos no consulta el catálogo', async () => {
        const { servicio, enCatalogo } = preparar({ data: [{ ...FILA, steps: [] }] });
        await servicio.findOne(TOKEN, ID);
        expect(enCatalogo).not.toHaveBeenCalled();
    });
});
