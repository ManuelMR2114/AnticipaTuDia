import { describe, expect, it } from 'vitest';
import { derivarPassword } from './credentials.js';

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
