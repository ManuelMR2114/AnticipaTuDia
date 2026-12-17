/**
 * Extrae el token de una cabecera «Authorization: Bearer <token>».
 * Única regla para SupabaseAuthGuard, @AccessToken y el logout: si
 * difirieran, el guard dejaría pasar una cabecera que luego se rechaza.
 */
export function extraerBearer(cabecera: string | undefined): string | null {
    return /^Bearer\s+(\S+)$/i.exec((cabecera ?? '').trim())?.[1] ?? null;
}
