import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { CreateUserDto } from './create-user.dto.js';

async function erroresDe(body: Record<string, unknown>) {
    const dto = plainToInstance(CreateUserDto, body);
    const errores = await validate(dto, { whitelist: true });
    return { dto, propiedades: errores.map((e) => e.property) };
}

const UUID = (n: number) => `11111111-1111-4111-8111-11111111111${n}`;

describe('CreateUserDto', () => {
    it('acepta un alta de personal y normaliza el correo', async () => {
        const { dto, propiedades } = await erroresDe({
            fullName: 'Ana Tutor',
            role: 'tutor',
            email: '  ANA@Colegio.ES ',
            password: 'password1',
        });
        expect(propiedades).toEqual([]);
        expect(dto.email).toBe('ana@colegio.es');
    });

    it('rechaza personal sin correo o con contraseña corta', async () => {
        expect((await erroresDe({ fullName: 'Ana', role: 'tutor', password: 'password1' })).propiedades).toContain('email');
        expect(
            (await erroresDe({ fullName: 'Ana', role: 'tutor', email: 'a@b.es', password: 'corta' })).propiedades,
        ).toContain('password');
    });

    it('rechaza un PIN que no sea de 4 dígitos', async () => {
        const { propiedades } = await erroresDe({
            fullName: 'Leo',
            role: 'student',
            access: { method: 'pin', pin: '12345' },
        });
        expect(propiedades).toContain('access');
    });

    it('exige exactamente 3 pictogramas, únicos y con formato UUID', async () => {
        const base = { fullName: 'Leo', role: 'student' };
        const dos = await erroresDe({ ...base, access: { method: 'pictogram', pictograms: [UUID(1), UUID(2)] } });
        expect(dos.propiedades).toContain('access');
        const repetidos = await erroresDe({
            ...base,
            access: { method: 'pictogram', pictograms: [UUID(1), UUID(1), UUID(2)] },
        });
        expect(repetidos.propiedades).toContain('access');
        const ok = await erroresDe({
            ...base,
            access: { method: 'pictogram', pictograms: [UUID(1), UUID(2), UUID(3)] },
        });
        expect(ok.propiedades).toEqual([]);
    });

    it('normaliza el patrón venga como array o como cadena con espacios', async () => {
        const deArray = await erroresDe({
            fullName: 'Leo',
            role: 'student',
            access: { method: 'pattern', pattern: ['circulo', 'triangulo', 'cuadrado', 'estrella'] },
        });
        expect(deArray.propiedades).toEqual([]);
        expect(deArray.dto.access?.pattern).toBe('circulo,triangulo,cuadrado,estrella');

        const deCadena = await erroresDe({
            fullName: 'Leo',
            role: 'student',
            access: { method: 'pattern', pattern: '  circulo,triangulo  ' },
        });
        expect(deCadena.dto.access?.pattern).toBe('circulo,triangulo');
    });

    it('rechaza un rol desconocido y un alumno sin access', async () => {
        expect((await erroresDe({ fullName: 'X', role: 'director' })).propiedades).toContain('role');
        expect((await erroresDe({ fullName: 'Leo', role: 'student' })).propiedades).toContain('access');
    });
});
