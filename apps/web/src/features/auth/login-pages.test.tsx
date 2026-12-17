// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import InicioSesionTutorFamilia from './pages/InicioSesionTutorFamilia';
import InicioSesionCodigo from '../student-login/pages/InicioSesionCodigo';
import InicioSesionPatron from '../student-login/pages/InicioSesionPatron';
import InicioSesionPictogramas from '../student-login/pages/InicioSesionPictogramas';

import { loginPersonal, loginAlumno } from '../../lib/api/auth';
import { listarPictogramasAlumno } from '../../lib/api/pictograms';

vi.mock('../../components/layout/PanelLateral', () => ({
  default: () => <div data-testid="panel-lateral" />,
}));

vi.mock('../accessibility/BotonAccesibilidad', () => ({
  default: () => <div data-testid="boton-accesibilidad" />,
}));

vi.mock('../../lib/api/auth', () => ({
  loginPersonal: vi.fn(),
  loginAlumno: vi.fn(),
}));

vi.mock('../../lib/api/pictograms', () => ({
  listarPictogramasAlumno: vi.fn(),
  filtrarPictogramas: (pictogramas: any[], consulta: string) => {
    const texto = consulta.trim().toLowerCase();
    if (!texto) return pictogramas;
    return pictogramas.filter((pic) =>
      pic.name.toLowerCase().includes(texto),
    );
  },
}));

const mockLoginPersonal = vi.mocked(loginPersonal);
const mockLoginAlumno = vi.mocked(loginAlumno);
const mockListarPictogramasAlumno = vi.mocked(listarPictogramasAlumno);

const session = {
  accessToken: 'token',
  user: {
    id: 'user-1',
    role: 'tutor',
  },
};

const studentSession = {
  accessToken: 'token',
  user: {
    id: 'student-1',
    role: 'student',
  },
};

const okResponse = (data: unknown) =>
  new Response(JSON.stringify(data), { status: 200 });

const errorResponse = (status: number) =>
  new Response(null, { status });

const personalProps = {
  rol: 'tutor' as const,
  onVolver: vi.fn(),
  onLoginExitoso: vi.fn(),
};

const studentProps = {
  estudiante: { id: 'student-1' },
  onVolver: vi.fn(),
  onLoginExitoso: vi.fn(),
};

const pictogramas = [
  {
    id: 'pic-1',
    name: 'Casa',
    description: 'Una casa',
    imageUrl: null,
    sortOrder: 1,
  },
  {
    id: 'pic-2',
    name: 'Árbol',
    description: 'Un árbol',
    imageUrl: null,
    sortOrder: 2,
  },
  {
    id: 'pic-3',
    name: 'Pan',
    description: 'Pan',
    imageUrl: null,
    sortOrder: 3,
  },
  {
    id: 'pic-4',
    name: 'Coche',
    description: 'Un coche',
    imageUrl: null,
    sortOrder: 4,
  },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockLoginPersonal.mockReset();
  mockLoginAlumno.mockReset();
  mockListarPictogramasAlumno.mockImplementation(async () => okResponse(pictogramas));
});

describe('InicioSesionTutorFamilia', () => {
  it('muestra error si el correo está vacío', async () => {
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Por favor, introduce tu correo y contraseña.');
    expect(mockLoginPersonal).not.toHaveBeenCalled();
  });

  it('muestra error si la contraseña está vacía', async () => {
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent('Por favor, introduce tu correo y contraseña.');
    expect(mockLoginPersonal).not.toHaveBeenCalled();
  });

  it('envía correo y contraseña y completa el login con credenciales correctas', async () => {
    mockLoginPersonal.mockResolvedValue(okResponse(session));
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(mockLoginPersonal).toHaveBeenCalledWith(
        'tutor@ejemplo.com',
        'secreto',
      );
      expect(personalProps.onLoginExitoso).toHaveBeenCalledWith(session);
    });
  });

  it('muestra error con credenciales incorrectas (401)', async () => {
    mockLoginPersonal.mockResolvedValue(errorResponse(401));
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'incorrecta' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Credenciales incorrectas',
    );
  });

  it('muestra error si el servicio no está disponible (503)', async () => {
    mockLoginPersonal.mockResolvedValue(errorResponse(503));
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Servicio no disponible',
    );
  });

  it('muestra error genérico con otros errores HTTP', async () => {
    mockLoginPersonal.mockResolvedValue(errorResponse(500));
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Error al iniciar sesión',
    );
  });

  it('muestra error si falla la conexión', async () => {
    mockLoginPersonal.mockRejectedValue(new Error('network'));
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con el servidor',
    );
  });

  it('rechaza un login correcto si el rol recibido no coincide con la pantalla', async () => {
    mockLoginPersonal.mockResolvedValue(
      okResponse({
        ...session,
        user: { ...session.user, role: 'family' },
      }),
    );
    render(<InicioSesionTutorFamilia {...personalProps} />);

    fireEvent.change(screen.getByLabelText('Correo Electronico'), {
      target: { value: 'tutor@ejemplo.com' },
    });
    fireEvent.change(screen.getByLabelText('Contraseña'), {
      target: { value: 'secreto' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Rol incorrecto');
    expect(personalProps.onLoginExitoso).not.toHaveBeenCalled();
  });
});

describe('InicioSesionCodigo', () => {
  it('rechaza un código vacío', async () => {
    render(<InicioSesionCodigo {...studentProps} />);

    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Por favor, escribe tu código.',
    );
    expect(mockLoginAlumno).not.toHaveBeenCalled();
  });

  it('recorta espacios del código antes de enviarlo', async () => {
    mockLoginAlumno.mockResolvedValue(okResponse(studentSession));
    render(<InicioSesionCodigo {...studentProps} />);

    fireEvent.change(screen.getByLabelText('Código'), {
      target: { value: '  1234  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(mockLoginAlumno).toHaveBeenCalledWith('student-1', '1234');
      expect(studentProps.onLoginExitoso).toHaveBeenCalledWith(studentSession);
    });
  });

  it('muestra error para un código incorrecto (401)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(401));
    render(<InicioSesionCodigo {...studentProps} />);

    fireEvent.change(screen.getByLabelText('Código'), {
      target: { value: '9999' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    // Un fallo de credencial muestra el mensaje de ayuda (HU de refuerzo), no el aviso rojo
    expect(await screen.findByRole('alert')).toHaveTextContent('Casi lo tienes');
  });

  it('muestra error si el servicio no está disponible (503)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(503));
    render(<InicioSesionCodigo {...studentProps} />);

    fireEvent.change(screen.getByLabelText('Código'), {
      target: { value: '1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Servicio no disponible',
    );
  });

  it('muestra error si falla la conexión', async () => {
    mockLoginAlumno.mockRejectedValue(new Error('network'));
    render(<InicioSesionCodigo {...studentProps} />);

    fireEvent.change(screen.getByLabelText('Código'), {
      target: { value: '1234' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con el servidor',
    );
  });
});

describe('InicioSesionPatron', () => {
  const puntos = () =>
    screen.getAllByRole('button', { name: /Punto \d+/ });

  it('no envía el patrón si tiene menos de 4 puntos', async () => {
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    fireEvent.keyDown(botones[0], { key: 'Enter' });
    fireEvent.keyDown(botones[1], { key: 'Enter' });
    fireEvent.keyDown(botones[2], { key: 'Enter' });
    fireEvent.keyDown(botones[2], { key: 'Enter' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Une al menos 4 puntos.',
    );
    expect(mockLoginAlumno).not.toHaveBeenCalled();
  });

  it('envía un patrón válido de al menos 4 puntos', async () => {
    mockLoginAlumno.mockResolvedValue(okResponse(studentSession));
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    fireEvent.keyDown(botones[0], { key: 'Enter' });
    fireEvent.keyDown(botones[1], { key: 'Enter' });
    fireEvent.keyDown(botones[2], { key: 'Enter' });
    fireEvent.keyDown(botones[3], { key: 'Enter' });
    fireEvent.keyDown(botones[3], { key: 'Enter' });

    await waitFor(() => {
      expect(mockLoginAlumno).toHaveBeenCalledWith(
        'student-1',
        '0,1,2,3',
      );
      expect(studentProps.onLoginExitoso).toHaveBeenCalledWith(studentSession);
    });
  });

  it('muestra error para un patrón incorrecto (401)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(401));
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    for (const indice of [0, 1, 2, 3]) {
      fireEvent.keyDown(botones[indice], { key: 'Enter' });
    }
    fireEvent.keyDown(botones[3], { key: 'Enter' });

    // Un fallo de credencial muestra el mensaje de ayuda (HU de refuerzo), no el aviso rojo
    expect(await screen.findByRole('alert')).toHaveTextContent('Casi lo tienes');
  });

  it('muestra error por demasiados intentos (429)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(429));
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    for (const indice of [0, 1, 2, 3]) {
      fireEvent.keyDown(botones[indice], { key: 'Enter' });
    }
    fireEvent.keyDown(botones[3], { key: 'Enter' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Demasiados intentos. Espera un momento.',
    );
  });

  it('muestra error si el servicio no está disponible (503)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(503));
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    for (const indice of [0, 1, 2, 3]) {
      fireEvent.keyDown(botones[indice], { key: 'Enter' });
    }
    fireEvent.keyDown(botones[3], { key: 'Enter' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Servicio no disponible',
    );
  });

  it('muestra error si falla la conexión', async () => {
    mockLoginAlumno.mockRejectedValue(new Error('network'));
    render(<InicioSesionPatron {...studentProps} />);

    const botones = puntos();
    for (const indice of [0, 1, 2, 3]) {
      fireEvent.keyDown(botones[indice], { key: 'Enter' });
    }
    fireEvent.keyDown(botones[3], { key: 'Enter' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con el servidor',
    );
  });
});

describe('InicioSesionPictogramas', () => {
  async function cargarPantalla() {
    render(<InicioSesionPictogramas {...studentProps} />);
    await waitFor(() => {
      expect(mockListarPictogramasAlumno).toHaveBeenCalledWith('student-1');
    });
  }

  it('carga los pictogramas del alumno', async () => {
    await cargarPantalla();

    expect(screen.getByRole('button', { name: 'Casa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Árbol' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pan' })).toBeInTheDocument();
  });

  it('muestra error si no se pueden cargar los pictogramas', async () => {
    mockListarPictogramasAlumno.mockResolvedValue(errorResponse(500));

    render(<InicioSesionPictogramas {...studentProps} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudieron cargar los pictogramas',
    );
  });

  it('muestra error si el alumno no tiene pictogramas configurados', async () => {
    mockListarPictogramasAlumno.mockResolvedValue(okResponse([]));

    render(<InicioSesionPictogramas {...studentProps} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Este alumno no tiene pictogramas configurados',
    );
  });

  it('envía los pictogramas en el orden de selección', async () => {
    mockLoginAlumno.mockResolvedValue(okResponse(studentSession));
    await cargarPantalla();

    fireEvent.click(screen.getByRole('button', { name: 'Pan' }));
    fireEvent.click(screen.getByRole('button', { name: 'Casa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Árbol' }));

    await waitFor(() => {
      expect(mockLoginAlumno).toHaveBeenCalledWith(
        'student-1',
        'pic-3|pic-1|pic-2',
      );
      expect(studentProps.onLoginExitoso).toHaveBeenCalledWith(studentSession);
    });
  });

  it('no permite seleccionar el mismo pictograma dos veces', async () => {
    await cargarPantalla();

    const casa = screen.getByRole('button', { name: 'Casa' });
    fireEvent.click(casa);
    fireEvent.click(casa);

    expect(mockLoginAlumno).not.toHaveBeenCalled();
    expect(casa).toHaveAttribute('aria-pressed', 'true');
  });

  it('bloquea un cuarto pictograma al alcanzar el límite de 3', async () => {
    mockLoginAlumno.mockResolvedValue(okResponse(studentSession));
    await cargarPantalla();

    fireEvent.click(screen.getByRole('button', { name: 'Casa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Árbol' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pan' }));

    await waitFor(() => {
      expect(mockLoginAlumno).toHaveBeenCalledTimes(1);
    });

    const coche = screen.getByRole('button', { name: 'Coche' });
    expect(coche).toBeDisabled();

    fireEvent.click(coche);

    expect(mockLoginAlumno).toHaveBeenCalledTimes(1);
  });

  it('muestra error para una secuencia incorrecta (401)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(401));
    await cargarPantalla();

    fireEvent.click(screen.getByRole('button', { name: 'Casa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Árbol' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pan' }));

    // Un fallo de credencial muestra el mensaje de ayuda (HU de refuerzo), no el aviso rojo
    expect(await screen.findByRole('alert')).toHaveTextContent('Casi lo tienes');
  });

  it('muestra error si el servicio no está disponible (503)', async () => {
    mockLoginAlumno.mockResolvedValue(errorResponse(503));
    await cargarPantalla();

    fireEvent.click(screen.getByRole('button', { name: 'Casa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Árbol' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Servicio no disponible',
    );
  });

  it('muestra error si falla la conexión', async () => {
    mockLoginAlumno.mockRejectedValue(new Error('network'));
    await cargarPantalla();

    fireEvent.click(screen.getByRole('button', { name: 'Casa' }));
    fireEvent.click(screen.getByRole('button', { name: 'Árbol' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pan' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo conectar con el servidor',
    );
  });
});