import { Transform, Type } from 'class-transformer';
import {
    ArrayMaxSize,
    ArrayMinSize,
    ArrayUnique,
    IsArray,
    IsEmail,
    IsIn,
    IsNotEmpty,
    IsObject,
    IsString,
    IsUUID,
    Matches,
    MaxLength,
    MinLength,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { normalizarPatron } from './credentials.js';

export const ROLES = [
    'student',
    'tutor',
    'teacher',
    'specialist',
    'family',
    'admin',
] as const;

const PIN_REGEX = /^\d{4}$/;

/**
 * Deja el patrón en su forma canónica (ver normalizarPatron en
 * credentials.ts) tanto si llega como cadena como si llega como array.
 */
const aPatronCanonico = ({ value }: { value: unknown }): unknown => {
    if (Array.isArray(value)) {
        return normalizarPatron(value.map((elemento) => String(elemento)).join(','));
    }

    return typeof value === 'string' ? normalizarPatron(value) : value;
};

/** Cómo entrará el estudiante. */
export class StudentAccessDto {
    @IsIn(['password', 'pin', 'pattern', 'pictogram'])
    method!: 'password' | 'pin' | 'pattern' | 'pictogram';

    @ValidateIf((o: StudentAccessDto) => o.method === 'password')
    @IsString()
    @MinLength(6)
    @MaxLength(128)
    password?: string;

    @ValidateIf((o: StudentAccessDto) => o.method === 'pin')
    @Matches(PIN_REGEX)
    pin?: string;

    @ValidateIf((o: StudentAccessDto) => o.method === 'pattern')
    @Transform(aPatronCanonico)
    @IsString()
    @IsNotEmpty()
    @MinLength(4)
    @MaxLength(128)
    pattern?: string;

    /** Los tres pictogramas elegidos y ordenados constituyen la contraseña. */
    @ValidateIf((o: StudentAccessDto) => o.method === 'pictogram')
    @IsArray()
    @ArrayMinSize(3)
    @ArrayMaxSize(3)
    @ArrayUnique()
    @IsUUID('all', { each: true })
    pictograms?: string[];
}

/**
 * Personal/familia/admin:
 * { fullName, role, email, password }
 *
 * Estudiante:
 * { fullName, role: 'student', access: { method, ... } }
 */
export class CreateUserDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(120)
    fullName!: string;

    @IsIn(ROLES)
    role!: (typeof ROLES)[number];

    @ValidateIf((o: CreateUserDto) => o.role !== 'student')
    @Transform(({ value }: { value: unknown }) =>
        typeof value === 'string' ? value.trim().toLowerCase() : value,
    )
    @IsEmail()
    @MaxLength(254)
    email?: string;

    @ValidateIf((o: CreateUserDto) => o.role !== 'student')
    @IsString()
    @MinLength(8)
    @MaxLength(128)
    password?: string;

    @ValidateIf((o: CreateUserDto) => o.role === 'student')
    @IsObject()
    @ValidateNested()
    @Type(() => StudentAccessDto)
    access?: StudentAccessDto;
}
