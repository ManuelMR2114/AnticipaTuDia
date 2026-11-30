import {
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import type { UserSummary, UserRole } from '@agenda/shared';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface PerfilLista {
    id: string;
    full_name: string;
    role: string;
    deactivated_at: string | null;
}

/** Lectura de usuarios para el panel de administración. */
@Injectable()
export class UsersService {
    private readonly logger = new Logger(UsersService.name);

    constructor(private readonly supabase: SupabaseService) { }

    /** Todos los usuarios, incluidos los dados de baja, ordenados por nombre. */
    async findAll(): Promise<UserSummary[]> {
        const [perfiles, correos] = await Promise.all([
            this.supabase.admin
                .from('profiles')
                .select('id, full_name, role, deactivated_at')
                .order('full_name', { ascending: true }),
            this.leerCorreos(),
        ]);

        if (perfiles.error) {
            this.logger.error(`Error listando usuarios: ${perfiles.error.message}`);
            throw new ServiceUnavailableException('Servicio no disponible');
        }

        const filas = (perfiles.data ?? []) as unknown as PerfilLista[];
        return filas.map((p) => ({
            id: p.id,
            fullName: p.full_name,
            // El correo de los alumnos es opaco (est-<uuid>@...invalid): no se muestra.
            email: p.role === 'student' ? null : (correos.get(p.id) ?? null),
            role: p.role as UserRole,
            deactivatedAt: p.deactivated_at,
        }));
    }

    /** Mapa id → correo leído de Auth (paginado: listUsers devuelve como máximo 1000 por página). */
    private async leerCorreos(): Promise<Map<string, string>> {
        const correos = new Map<string, string>();
        const porPagina = 1000;

        for (let page = 1; ; page++) {
            const { data, error } = await this.supabase.admin.auth.admin.listUsers({
                page,
                perPage: porPagina,
            });

            if (error) {
                this.logger.error(`Error leyendo correos de Auth: ${error.message}`);
                throw new ServiceUnavailableException('Servicio no disponible');
            }

            for (const usuario of data.users) {
                if (usuario.email) correos.set(usuario.id, usuario.email);
            }
            if (data.users.length < porPagina) break;
        }

        return correos;
    }
}
