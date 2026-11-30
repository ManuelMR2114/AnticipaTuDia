import {
    BadRequestException,
    Injectable,
    InternalServerErrorException,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service.js';
import { UserProfilesService } from './user-profiles.service.js';

/** Duración del bloqueo en Auth para una baja (≈100 años). */
const BAJA_INDEFINIDA = '876000h';

@Injectable()
export class UsersAdminService {
    private readonly logger = new Logger(UsersAdminService.name);

    constructor(
        private readonly supabase: SupabaseService,
        private readonly perfiles: UserProfilesService,
    ) { }

    /**
     * Baja lógica: bloquea el usuario en Auth (no podrá entrar ni renovar la sesión)
     * y marca el perfil. No se borra nada, para conservar el histórico.
     * Es idempotente: repetirla no cambia la fecha de baja original.
     */
    async deactivate(id: string, actorId: string): Promise<void> {
        if (id === actorId) {
            throw new BadRequestException('No puedes darte de baja a ti mismo');
        }
        await this.perfiles.leerPerfil(id); // 404 si no existe

        // Primero el bloqueo: si algo falla después, el fallo es hacia el lado seguro.
        const { error } = await this.supabase.admin.auth.admin.updateUserById(id, {
            ban_duration: BAJA_INDEFINIDA,
        });
        if (error) {
            this.logger.error(`No se pudo bloquear al usuario en Auth: ${error.message}`);
            throw new ServiceUnavailableException('Servicio no disponible');
        }

        const { error: errorPerfil } = await this.supabase.admin
            .from('profiles')
            .update({ deactivated_at: new Date().toISOString() })
            .eq('id', id)
            .is('deactivated_at', null);

        if (errorPerfil) {
            this.logger.error(`Error marcando la baja: ${errorPerfil.message}`);
            throw new InternalServerErrorException('No se pudo completar la baja');
        }
    }

    async setRole(id: string, role: string, actorId: string): Promise<{ id: string; role: string }> {
        if (id === actorId) {
            throw new BadRequestException('No puedes cambiar tu propio rol');
        }

        const perfil = await this.perfiles.leerPerfil(id);

        // Alumno y resto de roles tienen credenciales distintas (correo opaco + pictogramas/PIN).
        if ((perfil.role === 'student') !== (role === 'student')) {
            throw new BadRequestException(
                'No se puede cambiar un estudiante a otro rol ni al revés: crea un usuario nuevo',
            );
        }

        const { error } = await this.supabase.admin
            .from('profiles')
            .update({ role })
            .eq('id', id);

        if (error) {
            this.logger.error(`Error cambiando el rol: ${error.message}`);
            throw new InternalServerErrorException('No se pudo cambiar el rol');
        }

        return { id, role };
    }
}
