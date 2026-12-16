import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { PictogramsModule } from './pictogramas/pictogramas.module.js';
import { validateEnv } from './supabase/env.validation.js';
import { SupabaseModule } from './supabase/supabase.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ClassroomsModule } from './aulas/aulas.module.js';
import { UsersModule } from './users/users.module.js';
import { TasksModule } from './tareas/tareas.module.js';
import { StudentLinksModule } from './vinculos/vinculos.module.js';
import { PreferencesModule } from './preferencias/preferencias.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    // Techo global generoso por IP. Los login llevan su propio límite
    // (@Throttle en auth.controller.ts). Endurecer antes de producción:
    // hoy prima no estorbar las pruebas del frontend.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    SupabaseModule,
    PictogramsModule,
    AuthModule,
    ClassroomsModule,
    UsersModule,
    TasksModule,
    StudentLinksModule,
    PreferencesModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule { }