import {
    Injectable,
    Logger,
    ServiceUnavailableException,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { dbFailure, serviceFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { SessionResponse, StudentLoginMethod, UserRole } from '@agenda/shared';
import { derivarPassword, normalizarPatron } from '../users/credentials.js';

const MENSAJE_CREDENCIALES = 'Credenciales incorrectas';

interface ProfileRow {
    id: string;
    full_name: string;
    role: UserRole;
    deactivated_at: string | null;
}

interface StudentProfileRow extends ProfileRow {
    login_method: StudentLoginMethod | null;
}

@Injectable()
export class AuthService {
    private readonly logger = new Logger(AuthService.name);

    constructor(
        private readonly supabase: SupabaseService,
        private readonly config: ConfigService,
    ) { }

    /** Login de personal, familia y admin: correo + contraseña. */
    async loginStaff(email: string, password: string): Promise<SessionResponse> {
        const { data, error } = await this.supabase
            .createAnonClient()
            .auth.signInWithPassword({ email, password });

        if (error || !data.session) {
            // Credenciales malas (4xx) -> 401. Fallo del servicio -> 503.
            if (error?.status !== undefined && error.status < 500) {
                throw new UnauthorizedException(MENSAJE_CREDENCIALES);
            }
            throw serviceFailure(error ?? new Error('Sin sesión'), this.logger, 'auth/sign-in');
        }

        const { session } = data;

        const { data: profile, error: profileError } = await this.supabase.admin
            .from('profiles')
            .select('id, full_name, role, deactivated_at')
            .eq('id', data.user.id)
            .maybeSingle<ProfileRow>();

        if (profileError) {
            await this.revocarSesion(session.access_token);
            throw dbFailure(profileError, this.logger, 'profiles/select');
        }

        // Sin perfil, de baja o alumno (entra por su flujo): misma respuesta
        // que una credencial incorrecta, para no filtrar información.
        if (!profile || profile.deactivated_at !== null || profile.role === 'student') {
            await this.revocarSesion(session.access_token);
            throw new UnauthorizedException(MENSAJE_CREDENCIALES);
        }

        return {
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            user: { id: profile.id, fullName: profile.full_name, role: profile.role },
        };
    }

    /**
     * Login de estudiante: id del usuario + la contraseña que compone el frontend
     * (para pictogramas: los ids unidos con '|' en el orden elegido).
     * El método se lee del perfil, nunca de lo que envíe el cliente.
     */
    async loginStudent(id: string, password: string): Promise<SessionResponse> {
        const { data: profile, error: profileError } = await this.supabase.admin
            .from('profiles')
            .select('id, full_name, role, deactivated_at, login_method')
            .eq('id', id)
            .maybeSingle<StudentProfileRow>();

        if (profileError) {
            throw dbFailure(profileError, this.logger, 'profiles/select');
        }

        // Sin perfil, de baja o que no es alumno: misma respuesta que una
        // credencial incorrecta, para no filtrar información.
        if (!profile || profile.deactivated_at !== null || profile.role !== 'student') {
            throw new UnauthorizedException(MENSAJE_CREDENCIALES);
        }

        // El correo no está en profiles: vive en Auth.
        const { data: usuario, error: errorUsuario } =
            await this.supabase.admin.auth.admin.getUserById(id);

        if (errorUsuario && (errorUsuario.status === undefined || errorUsuario.status >= 500)) {
            throw serviceFailure(errorUsuario, this.logger, 'auth/get-user');
        }
        const email = usuario?.user?.email;
        if (!email) {
            throw new UnauthorizedException(MENSAJE_CREDENCIALES);
        }

        // Con contraseña normal se usa tal cual; con PIN, patrón o pictogramas se
        // "amplía" igual que en el alta (users.service.ts).
        const metodo = profile.login_method ?? 'password';
        // El patrón se deja en la forma canónica del alta (credentials.ts):
        // sin espacios en los extremos ni alrededor de las comas.
        const secretoCrudo = metodo === 'pattern' ? normalizarPatron(password) : password;
        const secreto = metodo === 'password'
            ? secretoCrudo
            : derivarPassword(
                this.config.getOrThrow<string>('PASSWORD_PEPPER'),
                profile.id,
                metodo,
                secretoCrudo,
            );

        const { data, error } = await this.supabase
            .createAnonClient()
            .auth.signInWithPassword({ email, password: secreto });

        if (error || !data.session) {
            // Credenciales malas (4xx) -> 401. Fallo del servicio -> 503.
            if (error?.status !== undefined && error.status < 500) {
                throw new UnauthorizedException(MENSAJE_CREDENCIALES);
            }
            throw serviceFailure(error ?? new Error('Sin sesión'), this.logger, 'auth/student-sign-in');
        }

        const { session } = data;

        return {
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            user: { id: profile.id, fullName: profile.full_name, role: profile.role },
            studentProfile: {
                id: profile.id,
                fullName: profile.full_name,
                loginMethod: metodo,
            },
};
    }


    /** Renueva una sesión usando el refresh token de Supabase. */
    async refreshSession(refreshToken: string): Promise<SessionResponse> {
        const { data, error } = await this.supabase
            .createAnonClient()
            .auth.refreshSession({ refresh_token: refreshToken });

        if (error || !data.session || !data.user) {
            // Refresh token inválido/expirado (4xx) -> 401.
            // Fallo del servicio de Auth -> 503.
            if (error?.status !== undefined && error.status < 500) {
                throw new UnauthorizedException('Sesión no válida');
            }
            throw serviceFailure(
                error ?? new Error('Sin sesión renovada'),
                this.logger,
                'auth/refresh-session',
            );
        }

        const { session, user } = data;

        const { data: profile, error: profileError } = await this.supabase.admin
            .from('profiles')
            .select('id, full_name, role, deactivated_at')
            .eq('id', user.id)
            .maybeSingle<ProfileRow>();

        if (profileError) {
            await this.revocarSesion(session.access_token);
            throw dbFailure(profileError, this.logger, 'profiles/select');
        }

        if (!profile || profile.deactivated_at !== null) {
            await this.revocarSesion(session.access_token);
            throw new UnauthorizedException('Sesión no válida');
        }

        return {
            accessToken: session.access_token,
            refreshToken: session.refresh_token,
            user: {
                id: profile.id,
                fullName: profile.full_name,
                role: profile.role,
            },
        };
    }


    /** La contraseña era correcta pero no se debe dar sesión: se revoca. */
    private async revocarSesion(accessToken: string): Promise<void> {
        try {
            await this.supabase.admin.auth.admin.signOut(accessToken);
        } catch (err) {
            this.logger.warn(`No se pudo revocar la sesión: ${String(err)}`);
        }
    }

    /** Cierre de sesión. */
    async logout(accessToken: string): Promise<void> {

        try {
            const { error } =
                await this.supabase.admin.auth.admin.signOut(
                    accessToken,
                    'local',
                );

            if (error) {
                throw serviceFailure(error, this.logger, 'auth/sign-out');
            }

        } catch (error) {

            if (error instanceof ServiceUnavailableException) {
                throw error;
            }

            throw serviceFailure(error, this.logger, 'auth/sign-out');
        }
    }
}