import { describe, expect, it } from 'vitest';
import { derivarPassword, normalizarPatron } from './credentials.js';

const PEPPER = 'pepper-de-test-de-mas-de-32-caracteres';

describe('derivarPassword', () => {
    it('es determinista: el alta y el login derivan lo mismo', () => {
        const a = derivarPassword(PEPPER, 'user-1', 'pin', '1234');
        const b = derivarPassword(PEPPER, 'user-1', 'pin', '1234');
        expect(a).toBe(b);
        expect(a.length).toBeGreaterThanOrEqual(6);
    });

    it('separa por método, usuario, valor y pepper (caso borde: mismo PIN, dos alumnos)', () => {
        const base = derivarPassword(PEPPER, 'user-1', 'pin', '1234');
        expect(derivarPassword(PEPPER, 'user-2', 'pin', '1234')).not.toBe(base);
        expect(derivarPassword(PEPPER, 'user-1', 'pattern', '1234')).not.toBe(base);
        expect(derivarPassword(PEPPER, 'user-1', 'pin', '1235')).not.toBe(base);
        expect(derivarPassword('otro-pepper-distinto-de-32-caracteres', 'user-1', 'pin', '1234')).not.toBe(base);
    });

    it('no contiene el secreto en claro', () => {
        expect(derivarPassword(PEPPER, 'user-1', 'pin', '9876')).not.toContain('9876');
    });
});

describe('normalizarPatron', () => {
    it('quita espacios de los extremos y alrededor de las comas', () => {
        expect(normalizarPatron('  0, 1, 2 ,5  ')).toBe('0,1,2,5');
        expect(normalizarPatron('circulo, triangulo')).toBe('circulo,triangulo');
    });

    it('ya canónico no cambia, y descarta elementos vacíos', () => {
        expect(normalizarPatron('0,1,2,5')).toBe('0,1,2,5');
        expect(normalizarPatron('0,,1,')).toBe('0,1');
        expect(normalizarPatron('   ')).toBe('');
    });

    it('alta con espacios y login sin espacios derivan la misma contraseña', () => {
        const alta = derivarPassword(PEPPER, 'user-1', 'pattern', normalizarPatron('0, 1, 2, 5'));
        const login = derivarPassword(PEPPER, 'user-1', 'pattern', normalizarPatron('0,1,2,5'));
        expect(alta).toBe(login);
    });
});
