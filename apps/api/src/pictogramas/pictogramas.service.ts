import { createHmac } from 'node:crypto';
import {
    Injectable,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import type { Pictogram } from '@agenda/shared';
import { dbFailure } from '../common/rpc-error.js';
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

/** Columnas de `pictograms` que pide toda consulta de este servicio. */
const CAMPOS_PICTOGRAMA = 'id, name, description, active, sort_order, arasaac_id';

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
    private readonly logger = new Logger(PictogramsService.name);

    constructor(
        private readonly supabaseService: SupabaseService,
        private readonly config: ConfigService,
    ) { }

    async findAll(): Promise<Pictogram[]> {
        const supabase = this.supabaseService.admin;

        const { data, error } = await supabase
            .from('pictograms')
            .select(CAMPOS_PICTOGRAMA)
            .eq('active', true)
            .order('sort_order', {
                ascending: true,
            });

        if (error) {
            throw dbFailure(error, this.logger, 'pictograms/select');
        }

        return ((data ?? []) as PictogramRow[]).map(aPictogram);
    }

    async findByStudent(id_student: string): Promise<Pictogram[]> {
        const supabase = this.supabaseService.admin;

        // Consultamos la tabla 'pictogram_credentials' y hacemos JOIN con 'pictograms' para obtener unicamente aquellos que pertenezcan al estudiante
        const { data, error } = await supabase
            .from('pictogram_credentials')
            .select(`user_id, pictograms!inner (${CAMPOS_PICTOGRAMA})`)
            .eq('user_id', id_student)
            .eq('pictograms.active', true);

        if (error) {
            throw dbFailure(error, this.logger, 'pictogram_credentials/select');
        }

        const rows = (data ?? []) as unknown as StudentPictogramRow[];
        const reales = rows.map((row) => aPictogram(row.pictograms));

        // Sin pictogramas configurados no hay nada que camuflar: el
        // frontend ya muestra «no tiene pictogramas» con la lista vacía.
        if (reales.length === 0) return [];

        // Los pictogramas del alumno SON su contraseña: devolver solo esos
        // revelaría el conjunto a cualquiera con su id. Se mezclan con
        // señuelos activos hasta TOTAL_EN_LOGIN y en orden aleatorio.
        // Los señuelos son SIEMPRE los mismos para cada alumno: si cambiaran
        // en cada petición, bastaría repetirla y quedarse con lo que se repite.
        const faltan = TOTAL_EN_LOGIN - reales.length;
        if (faltan <= 0) return mezclar(reales);

        const idsReales = reales.map((p) => p.id);
        const { data: candidatos, error: errorSenuelos } = await supabase
            .from('pictograms')
            .select(CAMPOS_PICTOGRAMA)
            .eq('active', true)
            .not('id', 'in', `(${idsReales.join(',')})`);

        if (errorSenuelos) {
            throw dbFailure(errorSenuelos, this.logger, 'pictograms/decoys');
        }

        const senuelos = this.ordenFijo(id_student, (candidatos ?? []) as PictogramRow[])
            .slice(0, faltan)
            .map(aPictogram);

        return mezclar([...reales, ...senuelos]);
    }

    /**
     * Orden pseudoaleatorio pero estable por alumno: HMAC con el pepper, para
     * que nadie pueda calcular de antemano qué pictogramas son los señuelos.
     */
    private ordenFijo(idAlumno: string, filas: PictogramRow[]): PictogramRow[] {
        const pepper = this.config.getOrThrow<string>('PASSWORD_PEPPER');
        const clave = (fila: PictogramRow) =>
            createHmac('sha256', pepper).update(`senuelo:${idAlumno}:${fila.id}`).digest('hex');
        return filas
            .map((fila) => ({ fila, orden: clave(fila) }))
            .sort((a, b) => a.orden.localeCompare(b.orden))
            .map(({ fila }) => fila);
    }
}