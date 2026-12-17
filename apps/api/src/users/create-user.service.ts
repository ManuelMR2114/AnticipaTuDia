import { randomBytes, randomUUID } from 'node:crypto';
import {
    BadRequestException,
    ConflictException,
    Injectable,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SessionResponse } from '@agenda/shared';
import { serviceFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';
import type { CreateUserDto, StudentAccessDto } from './create-user.dto.js';
import { derivarPassword } from './credentials.js';
import { UserProfilesService } from './user-profiles.service.js';

/** Correo opaco de los alumnos: nadie lo escribe. Probar que Supabase lo acepta. */
const DOMINIO_ALUMNOS = 'alumnos.anticipatudia.invalid';

/**
 * Valor de cada método en el enum login_method de profiles.
 * Enum real: password | pin | pattern | pictogram.
 */
const LOGIN_METHOD_DB: Record<StudentAccessDto['method'], string> = {
    password: 'password',
    pin: 'pin',
    pattern: 'pattern',
    pictogram: 'pictogram',
};

type UsuarioBasico = SessionResponse['user'];

/**
 * El DTO ya garantiza (ValidateIf) que el campo del método elegido viene
 * relleno; estas lecturas lo convierten a un valor no opcional sin `as`,
 * fallando con 400 si algún día un llamante se salta la validación.
 */
function obligatorio(valor: string | undefined, campo: string): string {
    if (valor === undefined || valor === '') {
        throw new BadRequestException(`Falta el campo obligatorio: ${campo}`);
    }
    return valor;
}

function pictogramasObligatorios(acceso: StudentAccessDto): string[] {
    if (!acceso.pictograms || acceso.pictograms.length === 0) {
        throw new BadRequestException('Falta el campo obligatorio: pictograms');
    }
    return acceso.pictograms;
}

/** Secreto crudo del alumno según su método (nunca para `password`). */
function secretoDe(acceso: StudentAccessDto): string {
    switch (acceso.method) {
        case 'pin':
            return obligatorio(acceso.pin, 'pin');
        case 'pattern':
            return obligatorio(acceso.pattern, 'pattern');
        case 'pictogram':
            return pictogramasObligatorios(acceso).join('|');
        default:
            throw new BadRequestException('Método de acceso no válido');
    }
}

@Injectable()
export class CreateUserService {
    private readonly logger = new Logger(CreateUserService.name);

    constructor(
        private readonly supabase: SupabaseService,
        private readonly config: ConfigService,
        private readonly perfiles: UserProfilesService,
    ) { }

    async create(dto: CreateUserDto): Promise<UsuarioBasico> {
        return dto.role === 'student' ? this.createStudent(dto) : this.createStaff(dto);
    }

    private async createStaff(dto: CreateUserDto): Promise<UsuarioBasico> {
        const { data, error } = await this.supabase.admin.auth.admin.createUser({
            email: obligatorio(dto.email, 'email'),
            password: obligatorio(dto.password, 'password'),
            email_confirm: true,
        });

        if (error || !data.user) {
            // Supabase usa 422 tanto para un correo repetido como para una
            // contraseña débil: se distingue por el código, no por el estado.
            if (error?.code === 'email_exists' || error?.code === 'user_already_exists') {
                throw new ConflictException('Ya existe un usuario con ese correo');
            }
            if (error?.code === 'weak_password') {
                throw new BadRequestException('La contraseña no cumple la política de seguridad');
            }
            throw serviceFailure(error ?? new Error('Sin usuario creado'), this.logger, 'auth/createUser');
        }

        const userId = data.user.id;
        try {
            await this.perfiles.guardarPerfil(userId, dto.fullName, dto.role);
        } catch (err) {
            await this.perfiles.eliminarUsuarioCreado(userId);
            throw err;
        }

        return { id: userId, fullName: dto.fullName, role: dto.role };
    }

    private async createStudent(dto: CreateUserDto): Promise<UsuarioBasico> {
        if (!dto.access) {
            throw new BadRequestException('Falta el campo obligatorio: access');
        }
        const acceso = dto.access;

        const pictograms = acceso.method === 'pictogram'
            ? pictogramasObligatorios(acceso)
            : null;
        if (pictograms) {
            await this.perfiles.comprobarPictogramas(pictograms);
        }

        // El secreto se resuelve antes de tocar Auth: si falta, es un 400
        // y no hay que deshacer ningún alta a medias.
        const secreto = acceso.method === 'password' ? null : secretoDe(acceso);

        // Con contraseña normal se crea ya con la definitiva; con PIN o pictogramas,
        // con una aleatoria y se sustituye en cuanto se conoce el id del usuario.
        const { data, error } = await this.supabase.admin.auth.admin.createUser({
            email: `est-${randomUUID()}@${DOMINIO_ALUMNOS}`,
            password: acceso.method === 'password'
                ? obligatorio(acceso.password, 'password')
                : randomBytes(32).toString('base64url'),
            email_confirm: true,
        });

        if (error || !data.user) {
            throw serviceFailure(error ?? new Error('Sin usuario creado'), this.logger, 'auth/createStudent');
        }

        const userId = data.user.id;

        try {
            if (secreto !== null) {
                const { error: errorPassword } = await this.supabase.admin.auth.admin.updateUserById(userId, {
                    password: derivarPassword(
                        this.config.getOrThrow<string>('PASSWORD_PEPPER'),
                        userId,
                        acceso.method,
                        secreto,
                    ),
                });
                if (errorPassword) {
                    throw serviceFailure(errorPassword, this.logger, 'auth/set-password');
                }
            }

            await this.perfiles.guardarPerfil(userId, dto.fullName, dto.role, LOGIN_METHOD_DB[acceso.method]);

            if (pictograms) {
                await this.perfiles.guardarPictogramas(userId, pictograms);
            }
        } catch (err) {
            // No dejar un usuario a medias (Auth, perfil o pictogramas).
            await this.perfiles.eliminarUsuarioCreado(userId);
            throw err;
        }

        return { id: userId, fullName: dto.fullName, role: dto.role };
    }
}
