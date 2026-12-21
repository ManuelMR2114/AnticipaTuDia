import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { THROTTLERS } from './common/throttlers.js';
import { PictogramsModule } from './pictogramas/pictogramas.module.js';
import { validateEnv } from './supabase/env.validation.js';
import { SupabaseModule } from './supabase/supabase.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ClassroomsModule } from './aulas/aulas.module.js';
import { UsersModule } from './users/users.module.js';
import { TasksModule } from './tareas/tareas.module.js';
import { StudentLinksModule } from './vinculos/vinculos.module.js';
import { PreferencesModule } from './preferencias/preferencias.module.js';
import { TaskTemplatesModule } from './plantillas/plantillas.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    // Ver common/throttlers.ts: techo global por IP y límite por cuenta en los login.
    ThrottlerModule.forRoot(THROTTLERS),
    SupabaseModule,
    PictogramsModule,
    AuthModule,
    ClassroomsModule,
    UsersModule,
    TasksModule,
    StudentLinksModule,
    PreferencesModule,
    TaskTemplatesModule,
  ],
  controllers: [AppController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule { }