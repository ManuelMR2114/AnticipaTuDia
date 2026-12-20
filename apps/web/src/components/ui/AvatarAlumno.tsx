import { avatarDeAlumno } from './calculoAvatar';

// HU-67: avatar del alumno (animal y color propios) para reconocerlo de un vistazo.

const TAMANOS = {
  pequeno: 'size-[clamp(40px,3vw,52px)] rounded-xl',
  normal: 'size-[clamp(56px,4.2vw,76px)] rounded-2xl',
  grande: 'size-[clamp(88px,7vw,128px)] rounded-3xl',
} as const;

interface AvatarAlumnoProps {
  studentId: string;
  /** Nombre del alumno para el texto alternativo. */
  nombre: string;
  tamano?: keyof typeof TAMANOS;
  /**
   * Decorativo cuando el nombre ya está escrito al lado: así el lector de
   * pantalla no lo repite. Si va solo, se anuncia «Avatar de <nombre>».
   */
  decorativo?: boolean;
  className?: string;
}

export default function AvatarAlumno({
  studentId,
  nombre,
  tamano = 'normal',
  decorativo = false,
  className = '',
}: AvatarAlumnoProps) {
  const avatar = avatarDeAlumno(studentId);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden border-2 border-borde p-1 ${TAMANOS[tamano]} ${avatar.fondo} ${className}`}
      data-animal={avatar.animal}
    >
      <img
        src={avatar.src}
        alt={decorativo ? '' : `Avatar de ${nombre}`}
        aria-hidden={decorativo || undefined}
        draggable={false}
        className="size-full rounded-[inherit] bg-white object-contain"
      />
    </span>
  );
}
