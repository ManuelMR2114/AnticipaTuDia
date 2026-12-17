/**
 * Clave del límite de intentos de login: la CUENTA, no la IP. Toda un aula
 * sale a internet con la misma IP; con la clave por IP, los fallos de unos
 * alumnos agotaban el cupo de los demás a primera hora. Por cuenta, cada
 * alumno solo se bloquea a sí mismo, y un ataque a una cuenta sigue limitado
 * aunque cambie de IP. Sin cuenta en el cuerpo, se usa la IP.
 */
export function rastrearPorCuenta(req: Record<string, any>): string {
    const cuerpo: unknown = req.body;
    if (typeof cuerpo === 'object' && cuerpo !== null) {
        const { studentId, email } = cuerpo as { studentId?: unknown; email?: unknown };
        if (typeof studentId === 'string' && studentId !== '') return `alumno:${studentId}`;
        if (typeof email === 'string' && email.trim() !== '') {
            return `correo:${email.trim().toLowerCase()}`;
        }
    }
    return String(req.ip);
}
