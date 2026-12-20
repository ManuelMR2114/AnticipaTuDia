// Atribución que exige la licencia CC BY-NC-SA de los pictogramas de ARASAAC (HU-69).
// Discreta y fija en una esquina para no mover el diseño de la pantalla.
export default function CreditoArasaac({ className = '' }: { className?: string }) {
  return (
    <p
      className={`pointer-events-none fixed right-2 bottom-1 z-10 text-[11px] leading-tight text-[#444] ${className}`}
    >
      Pictogramas:{' '}
      <a
        href="https://arasaac.org"
        target="_blank"
        rel="noopener noreferrer"
        className="anillo-foco pointer-events-auto underline"
      >
        Sergio Palao. ARASAAC
      </a>{' '}
      (Gobierno de Aragón), licencia CC BY-NC-SA
    </p>
  );
}
