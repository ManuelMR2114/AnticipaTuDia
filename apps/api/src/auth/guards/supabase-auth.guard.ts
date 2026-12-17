
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';

import type { UserRole } from '@agenda/shared';
import { dbFailure, serviceFailure } from '../../common/rpc-error.js';
import { SupabaseService } from '../../supabase/supabase.service.js';
import { extraerBearer } from './bearer-token.js';

interface AuthenticatedRequest {
  headers: {
    authorization?: string;
  };
  user?: {
    sub: string;
    role: string;
    user_role: UserRole;
    email?: string;
  };
}

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private readonly logger = new Logger(SupabaseAuthGuard.name);

  constructor(
    private readonly supabase: SupabaseService,
  ) { }

  async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();

    // 1. Obtener token Bearer
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException(
        'Token no proporcionado',
      );
    }

    const token = extraerBearer(authHeader);

    if (!token) {
      throw new UnauthorizedException(
        'Formato de autorización incorrecto',
      );
    }

    try {
      // 2. Verificar el JWT contra Supabase Auth
      const {
        data: { user },
        error: authError,
      } = await this.supabase.admin.auth.getUser(token);

      if (authError || !user) {
        throw new UnauthorizedException(
          'Token inválido o expirado',
        );
      }

      // 3. Consultar el perfil actualizado
      const {
        data: perfil,
        error: profileError,
      } = await this.supabase.admin
        .from('profiles')
        .select('role, deactivated_at')
        .eq('id', user.id)
        .maybeSingle<{
          role: UserRole;
          deactivated_at: string | null;
        }>();

      if (profileError) {
        throw dbFailure(profileError, this.logger, 'profiles/select');
      }

      // 4. Rechazar usuarios inexistentes o dados de baja
      if (
        !perfil ||
        perfil.deactivated_at !== null
      ) {
        throw new UnauthorizedException(
          'Cuenta desactivada o inexistente',
        );
      }

      // 5. Incorporar el rol actualizado a la petición
      request.user = {
        sub: user.id,
        role: perfil.role,
        user_role: perfil.role,
        email: user.email,
      };

      return true;

    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }

      throw serviceFailure(error, this.logger, 'auth/verify-session');
    }
  }
}
