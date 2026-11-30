import {
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';

import type { Pictogram } from '@agenda/shared';
import { SupabaseService } from '../supabase/supabase.service.js';

interface PictogramRow {
    id: string;
    name: string;
    description: string;
    active: boolean;
    sort_order: number;
    arasaac_id: number | null;
}

// Esta interfazz al igual que la anterior, sirve para poder mapear los datos enviados como json a una interfaz más clara
interface StudentPictogramRow {
    user_id: string;
    pictograms: PictogramRow;
}

/** Total de pictogramas que ve el alumno al entrar: los suyos + señuelos. */
const TOTAL_EN_LOGIN = 9;

function aPictogram(row: PictogramRow): Pictogram {
    return {
        id: row.id,
        name: row.name,
        description: row.description,
        imageUrl:
            row.arasaac_id !== null
                ? `https://static.arasaac.org/pictograms/${row.arasaac_id}/${row.arasaac_id}_500.png`
                : null,
        sortOrder: row.sort_order,
    };
}

function mezclar<T>(items: T[]): T[] {
    const copia = [...items];
    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
}

@Injectable()
export class PictogramsService {
    constructor(
        private readonly supabaseService: SupabaseService,
    ) { }

    async findAll(): Promise<Pictogram[]> {
        const supabase = this.supabaseService.admin;

        const { data, error } = await supabase
            .from('pictograms')
            .select(`
        id,
        name,
        description,
        active,
        sort_order,
        arasaac_id
      `)
            .eq('active', true)
            .order('sort_order', {
                ascending: true,
            });

        if (error) {
            throw new InternalServerErrorException(
                'No se pudieron obtener los pictogramas',
            );
        }

        return ((data ?? []) as PictogramRow[]).map(aPictogram);
    }

    async findByStudent(id_student: string): Promise<Pictogram[]> {
        const supabase = this.supabaseService.admin;

        // Consultamos la tabla 'pictogram_credentials' y hacemos JOIN con 'pictograms' para obtener unicamente aquellos que pertenezcan al estudiante
        const { data, error } = await supabase
            .from('pictogram_credentials')
            .select(`
                user_id,
                pictograms!inner (
                    id,
                    name,
                    description,
                    active,
                    sort_order,
                    arasaac_id
                )
            `)
            .eq('user_id', id_student)
            .eq('pictograms.active', true);

        if (error) {
            throw new InternalServerErrorException(
                'No se pudieron obtener los pictogramas del estudiante',
            );
        }

        const rows = (data ?? []) as unknown as StudentPictogramRow[];
        const reales = rows.map((row) => aPictogram(row.pictograms));

        // Sin pictogramas configurados no hay nada que camuflar: el
        // frontend ya muestra «no tiene pictogramas» con la lista vacía.
        if (reales.length === 0) return [];

        // Los pictogramas del alumno SON su contraseña: devolver solo esos
        // revelaría el conjunto a cualquiera con su id. Se mezclan con
        // señuelos activos hasta TOTAL_EN_LOGIN y en orden aleatorio.
        const faltan = TOTAL_EN_LOGIN - reales.length;
        if (faltan <= 0) return mezclar(reales);

        const idsReales = reales.map((p) => p.id);
        const { data: candidatos, error: errorSenuelos } = await supabase
            .from('pictograms')
            .select(`
        id,
        name,
        description,
        active,
        sort_order,
        arasaac_id
      `)
            .eq('active', true)
            .not('id', 'in', `(${idsReales.join(',')})`);

        if (errorSenuelos) {
            throw new InternalServerErrorException(
                'No se pudieron obtener los pictogramas del estudiante',
            );
        }

        const senuelos = mezclar((candidatos ?? []) as PictogramRow[])
            .slice(0, faltan)
            .map(aPictogram);

        return mezclar([...reales, ...senuelos]);
    }
}