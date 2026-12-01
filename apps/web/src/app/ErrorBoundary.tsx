import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  haFallado: boolean;
}

/**
 * Red de seguridad del shell: si cualquier pantalla explota al renderizar
 * (incluido un chunk lazy que no carga tras un despliegue), se muestra un
 * aviso con salida en vez de una pantalla en blanco.
 */
export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { haFallado: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { haFallado: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Sin servicio de errores remoto: al menos queda en consola.
    console.error('Error capturado por ErrorBoundary:', error, info.componentStack);
  }

  private reintentar = (): void => {
    this.setState({ haFallado: false });
  };

  private recargar = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.haFallado) return this.props.children;

    return (
      <main className="flex min-h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-titulo font-bold text-black">Algo no ha salido bien</h1>
        <p role="alert" className="max-w-xl text-subtitulo text-black">
          Ha ocurrido un error al mostrar esta pantalla. Puedes reintentar o
          recargar la página; si sigue pasando, pide ayuda a tu tutor.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={this.reintentar}
            className="anillo-foco rounded-xl border-[1.5px] border-azul-oscuro bg-azul-oscuro px-5 py-2.5 font-semibold text-white"
          >
            Reintentar
          </button>
          <button
            type="button"
            onClick={this.recargar}
            className="anillo-foco rounded-xl border-[1.5px] border-azul-oscuro px-5 py-2.5 font-semibold text-azul-oscuro"
          >
            Recargar la página
          </button>
        </div>
      </main>
    );
  }
}
