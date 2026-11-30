import { Global, Module } from '@nestjs/common';
import { SupabaseService } from './supabase.service.js';

/**
 * Global a propósito: SupabaseService es infraestructura transversal
 * (lo inyectan todos los módulos de dominio), como ConfigModule.
 * Por eso ningún módulo debe importar SupabaseModule: sobra.
 */
@Global()
@Module({
    providers: [SupabaseService],
    exports: [SupabaseService],
})
export class SupabaseModule { }
