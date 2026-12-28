import { cx } from "./ui";

/**
 * Piso de ginásio visto de cima, em metros (40 × 20): futsal em branco,
 * basquete em verde claro e vôlei em amarelo, nas medidas oficiais.
 */
export function Quadra({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-1 -1 42 22"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={cx("pointer-events-none", className)}
      fill="none"
      strokeWidth={0.12}
    >
      <g stroke="#fff">
        <rect width="40" height="20" />
        <path d="M20 0v20M0 2.5a6 6 0 0 1 6 6v3a6 6 0 0 1-6 6M40 2.5a6 6 0 0 0-6 6v3a6 6 0 0 0 6 6" />
        <circle cx="20" cy="10" r="3" />
      </g>
      <g stroke="#5fc597">
        <rect x="6" y="2.5" width="28" height="15" />
        <rect x="6" y="7.55" width="5.8" height="4.9" fill="#0f7049" />
        <rect x="28.2" y="7.55" width="5.8" height="4.9" fill="#0f7049" />
        <circle cx="11.8" cy="10" r="1.8" />
        <circle cx="28.2" cy="10" r="1.8" />
        <circle cx="20" cy="10" r="1.8" />
        <path d="M6 3.4h2.99a6.75 6.75 0 0 1 0 13.2H6M34 3.4h-2.99a6.75 6.75 0 0 0 0 13.2H34" />
      </g>
      <g stroke="#ffd21f">
        <rect x="11" y="5.5" width="18" height="9" />
        <path d="M17 5.5v9M23 5.5v9" />
      </g>
    </svg>
  );
}

/** Quadra ao fundo de uma faixa, sumindo para o lado do texto. */
export function FundoQuadra() {
  return (
    <div
      aria-hidden
      className="absolute inset-y-0 right-0 -z-10 w-full opacity-50 [mask-image:linear-gradient(to_left,black,transparent_60%)] sm:w-3/4"
    >
      <Quadra className="h-full w-full" />
    </div>
  );
}
