import {
    BadRequestException,
    Injectable,
    InternalServerErrorException,
    Logger,
    NotFoundException,
    ServiceUnavailableException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';

export interface PerfilBasico {
    id: string;
    role: string;
    deactivated_at: string | null;
}

/**
 * Operaciones sobre `profiles` y credenciales de pictogramas que
 * comparten el alta (CreateUserService) y la administración
 * (UsersAdminService). Sin casos de uso propios: solo persistencia.
 */
@Injectable()
export class UserProfilesService {
    private readonly logger = new Logger(UserProfilesService.name);

    constructor(private readonly supabase: SupabaseService) { }

    /**
     * upsert y no insert: si existe un trigger sobre auth.users que ya crea el
     * perfil, esto lo completa; si no existe, lo crea.
     */
    async guardarPerfil(
        id: string,
        fullName: string,
        role: string,
        loginMethod?: string,
    ): Promise<void> {
        const { error } = await this.supabase.admin.from('profiles').upsert(
            {
                id,
                full_name: fullName,
                role,
                ...(loginMethod ? { login_method: loginMethod } : {}),
            },
            { onConflict: 'id' },
        );

        if (error) {
            this.logger.error(`Error guardando perfil: ${error.message}`);
            throw new InternalServerErrorException('No se pudo crear el usuario');
        }
    }

    /**
     * Guarda QUÉ pictogramas tiene el alumno (el conjunto), nunca el orden: el
     * orden es la contraseña. Se insertan ordenados por id para que el orden
     * físico de las filas tampoco coincida con el de la contraseña.
     */
    async guardarPictogramas(userId: string, ids: string[]): Promise<void> {
        const filas = [...ids].sort().map((pictogram_id) => ({ user_id: userId, pictogram_id }));

        const { error } = await this.supabase.admin.from('pictogram_credentials').insert(filas);
        if (error) {
            this.logger.error(`Error guardando pictogramas del alumno: ${error.message}`);
            throw new InternalServerErrorException('No se pudo crear el usuario');
        }
    }

    /**
     * Deshace un alta a medias. Las FK impiden borrar el usuario de Auth mientras
     * existan su perfil o sus pictogramas, así que se borra en este orden.
     */
    async eliminarUsuarioCreado(id: string): Promise<void> {
        try {
            await this.supabase.admin.from('pictogram_credentials').delete().eq('user_id', id);
            await this.supabase.admin.from('profiles').delete().eq('id', id);
            const { error } = await this.supabase.admin.auth.admin.deleteUser(id);
            if (error) {
                this.logger.error(`Usuario ${id} quedó a medias en Auth: ${error.message}`);
            }
        } catch (err) {
            this.logger.error(`No se pudo deshacer el alta de ${id}: ${String(err)}`);
        }
    }

    async leerPerfil(id: string): Promise<PerfilBasico> {
        const { data, error } = await this.supabase.admin
            .from('profiles')
            .select('id, role, deactivated_at')
            .eq('id', id)
            .maybeSingle<PerfilBasico>();

        if (error) {
            this.logger.error(`Error leyendo perfil: ${error.message}`);
            throw new ServiceUnavailableException('Servicio no disponible');
        }
        if (!data) {
            throw new NotFoundException('Usuario no encontrado');
        }
        return data;
    }

    /** Evita contraseñas imposibles: todos los pictogramas deben existir y estar activos. */
    async comprobarPictogramas(ids: string[]): Promise<void> {
        const { data, error } = await this.supabase.admin
            .from('pictograms')
            .select('id')
            .eq('active', true)
            .in('id', ids);

        if (error) {
            this.logger.error(`Error comprobando pictogramas: ${error.message}`);
            throw new ServiceUnavailableException('Servicio no disponible');
        }
        if ((data ?? []).length !== ids.length) {
            throw new BadRequestException('Algún pictograma no existe o no está activo');
        }
    }
}
