import { createHmac } from 'node:crypto';

export type MetodoSecreto = 'pin' | 'pictogram' | 'password' | 'pattern';

/**
 * Forma canónica del patrón: elementos separados por comas y sin
 * espacios alrededor ni en los extremos ("0, 1, 2 ,5" -> "0,1,2,5").
 * Es la ÚNICA normalización y la usan igual el alta (CreateUserDto) y
 * el login (AuthService): si difirieran, un patrón escrito con
 * espacios en el alta no coincidiría nunca con el que compone el
 * frontend al entrar (join(',') sin espacios).
 */
export function normalizarPatron(valor: string): string {
    return valor
        .split(',')
        .map((elemento) => elemento.trim())
        .filter((elemento) => elemento !== '')
        .join(',');
}

/**
 * Contraseña larga que se guarda en Supabase Auth a partir del PIN o de la
 * secuencia de pictogramas. Se usa tanto en el alta como en el login: tiene
 * que ser idéntica en los dos sitios.
 * Esto es porque supabase pide como minimo 6 caracteres, pero un pin de 4 
 * digitos o una secuencia de pictogramas que sean 3 numeros no es suficiente
 * con HMAC se alarga y aporta tanto robustez como solventar ese problema del
 * minimo
 */
export function derivarPassword(
    pepper: string,
    userId: string,
    metodo: MetodoSecreto,
    valor: string,
): string {
    return createHmac('sha256', pepper)
        .update(`${metodo}:${userId}:${valor}`)
        .digest('base64url');
}
