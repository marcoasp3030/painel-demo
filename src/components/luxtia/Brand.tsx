/** Logo Skyone. `light` (texto branco) para fundo marinho, `dark` para fundo claro. */
export function LogoSkyone({
  tone = "light",
  className = "h-6",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <img
      src={tone === "light" ? "/images/marca/skyone-logo-branco.png" : "/images/marca/skyone-logo.png"}
      alt="Skyone"
      className={`block w-auto max-w-full shrink-0 ${className}`}
    />
  );
}

/** Só o símbolo da Skyone, para o menu recolhido. */
export function SimboloSkyone({ className = "size-8" }: { className?: string }) {
  return (
    <img
      src="/images/marca/skyone-simbolo.png"
      alt="Skyone"
      className={`block shrink-0 object-contain ${className}`}
    />
  );
}

/** Símbolo do LuxBrain num quadrado claro: o traço roxo do logo some sobre o marinho sem ele. */
export function SimboloLuxbrain({ className = "size-8" }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ${className}`}
    >
      <img
        src="/images/marca/luxbrain-simbolo.png"
        alt=""
        aria-hidden
        className="size-full object-contain p-1"
      />
    </span>
  );
}

/** Nome do produto. `light` para fundo marinho, `dark` para fundo claro. */
export function MarcaLuxbrain({ tone = "light" }: { tone?: "light" | "dark" }) {
  return (
    <span
      className={`font-sans text-lg font-bold tracking-tight ${tone === "light" ? "text-base-50" : "text-ink-900"}`}
    >
      LuxBrain
    </span>
  );
}

export function GoldRule({ className = "" }: { className?: string }) {
  return <div className={`h-px w-12 bg-gold-500 ${className}`} />;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-medium uppercase tracking-[0.18em] text-ink-500">{children}</p>;
}
