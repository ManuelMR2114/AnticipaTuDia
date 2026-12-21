// Panel lateral de la izquierda: se repite en todas las pantallas de inicio.
// Todo se mide con la altura de la ventana para que quepa sin scroll, también
// con la letra grande del botón de accesibilidad.
export default function PanelLateral() {
  return (
    <aside className="flex w-[38%] shrink-0 flex-col justify-center gap-[5vh] overflow-hidden bg-azul-oscuro px-[3.5vw] py-[5vh] text-white">
      {/* Logo: el PNG trae margen transparente, por eso el margen negativo (proporcional a su tamaño) */}
      <img
        src="/logo-app-sin-fondo.png"
        alt="Logo AnticipaTuDía"
        className="-my-[3vh] -ml-[6vh] block h-[clamp(140px,34vh,340px)] w-auto self-start"
      />

      {/* Frases */}
      <div>
        <p className="mb-[3vh] text-lateral-sub font-normal italic">TU AGENDA, TU MANERA</p>

        <h1 className="mb-[3.5vh] text-[length:calc(clamp(1.8rem,3vw,3.6rem)*var(--escala-texto))] leading-[1.15] font-bold text-balance">
          Organiza tu día
          <br />
          Avanza a tu ritmo
        </h1>

        <p className="text-lateral-desc leading-[1.2] font-normal text-balance">
          Una agenda accesible y personal para acompañarte en cada paso
        </p>
      </div>
    </aside>
  );
}
