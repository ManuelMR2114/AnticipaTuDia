import {
    Injectable,
    Logger,
    NotFoundException
} from '@nestjs/common';

import type {
    Classroom,
    ClassroomStudent,
    StudentLoginMethod,
} from '@agenda/shared';
import { dbFailure } from '../common/rpc-error.js';
import { SupabaseService } from '../supabase/supabase.service.js';

// Fila de la tabla "classrooms" en Supabase (snake_case)
interface ClassroomRow {
    id: string;
    name: string;
    group_name: string | null;
}

// Fila de "student-classroom" con el aula anidada (join de findByStudent)
interface StudentClassroomRow {
    student: string;
    classrooms: ClassroomRow;
}

//interfaz para recibir los datos de supabase
interface StudentProfileRow {
    student: string;
    profiles: {
        id: string;
        full_name: string;
        login_method: StudentLoginMethod | null;
    };
}

@Injectable()
export class ClassroomsService {
    private readonly logger = new Logger(ClassroomsService.name);

    constructor(
        private readonly supabaseService: SupabaseService,
    ) { }

    async findAll(): Promise<Classroom[]> {
        const supabase = this.supabaseService.admin;

        const { data, error } = await supabase
            .from('classrooms')
            .select('id, name, group_name')
            .not('name', 'is', null) // "name" admite nulos en la BD: ignoramos aulas sin nombre
            .order('name', {
                ascending: true,
            });

        if (error) {
            throw dbFailure(error, this.logger, 'classrooms/select');
        }

        return ((data ?? []) as ClassroomRow[]).map((classroom) => ({
            id: classroom.id,
            name: classroom.name,
            groupName: classroom.group_name,
        }));
    }

    async findByStudent(id_student: string): Promise<Classroom> {
        const supabase = this.supabaseService.admin;

        const { data, error } = await supabase
            .from('student-classroom')
            .select(`
                    student,
                    classrooms!inner (
                        id,
                        name,
                        group_name
                    )
                `)
            .eq('student', id_student)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                throw new NotFoundException(
                    `El estudiante con ID ${id_student} no está asignado a ninguna aula`,
                );
            }
            throw dbFailure(error, this.logger, 'student-classroom/by-student');
        }

        // Supabase devuelve el objeto anidado classrooms
        const classroom = (data as unknown as StudentClassroomRow).classrooms;

        return {
            id: classroom.id,
            name: classroom.name,
            groupName: classroom.group_name,
        };
    }

    /** Alumnos del aula con nombre completo: solo para rutas autenticadas. */
    async findByClass(classId: string): Promise<ClassroomStudent[]> {
        return this.obtenerAlumnos(classId);
    }

    /**
     * Versión mínima para la pantalla pública «¿Quién eres?» (pre-login):
     * mismo contrato, pero `fullName` va recortado a nombre + inicial del
     * apellido (p. ej. «Lucía M.») para no exponer apellidos de menores
     * sin sesión. Si dos alumnos del aula coinciden, se alarga el apellido
     * letra a letra hasta que se pueden distinguir.
     */
    async findForLogin(classId: string): Promise<ClassroomStudent[]> {
        const alumnos = await this.obtenerAlumnos(classId);
        return alumnos.map((alumno) => ({
            ...alumno,
            fullName: nombreParaLogin(alumno.fullName, alumnos),
        }));
    }

    private async obtenerAlumnos(classId: string): Promise<ClassroomStudent[]> {
        const supabase = this.supabaseService.admin;

        // 1. Consultamos la tabla 'student-classroom' filtrando por el id del aula
        const { data, error } = await supabase
            .from('student-classroom')
            .select(`
            student,
            profiles!inner (
            id,
            full_name,
            login_method
            )
        `)
            .eq('classroom', classId)
            .eq('profiles.role', 'student')
            .is('profiles.deactivated_at', null);

        if (error) {
            throw dbFailure(error, this.logger, 'student-classroom/students');
        }

        const rows = (data ?? []) as unknown as StudentProfileRow[];

        // Orden alfabético en español en el servidor (un aula tiene pocos alumnos).
        return rows
            .map((row) => ({
                id: row.profiles.id,
                fullName: row.profiles.full_name,
                loginMethod: row.profiles.login_method,
            }))
            .sort((a, b) => a.fullName.localeCompare(b.fullName, 'es'));
    }


}

/** «Lucía Martín Ruiz» -> «Lucía M.»; con colisión en el aula, «Lucía Mar.»… */
function nombreParaLogin(fullName: string, aula: ClassroomStudent[]): string {
    const partes = fullName.trim().split(/\s+/);
    if (partes.length < 2) return fullName.trim();

    const [nombre, apellido, ...resto] = partes;
    const otros = aula
        .map((a) => a.fullName.trim().split(/\s+/))
        .filter((p) => p.length >= 2 && p[0] === nombre && p[1] !== apellido);

    let letras = 1;
    while (
        letras < apellido.length &&
        otros.some((p) => p[1].startsWith(apellido.slice(0, letras)))
    ) {
        letras++;
    }

    const base = `${nombre} ${apellido.slice(0, letras)}.`;
    // Mismo nombre y mismo primer apellido: ayuda la inicial del segundo.
    const gemelo = aula.some(
        (a) => a.fullName !== fullName && nombreParaLoginBase(a.fullName) === nombreParaLoginBase(fullName),
    );
    return gemelo && resto.length > 0 ? `${base} ${resto[0][0]}.` : base;
}

function nombreParaLoginBase(fullName: string): string {
    const partes = fullName.trim().split(/\s+/);
    return partes.length < 2 ? fullName.trim() : `${partes[0]} ${partes[1][0]}.`;
}