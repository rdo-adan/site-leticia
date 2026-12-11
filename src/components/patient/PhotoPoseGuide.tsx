/**
 * Ilustrações-modelo para o paciente tirar as fotos da avaliação corporal
 * sempre do mesmo jeito (padrão usado pela medição da silhueta).
 */

type Pose = "photo_front" | "photo_side" | "photo_back";

const FIGURE = "currentColor";

function Figure({ pose }: { pose: Pose }) {
  if (pose === "photo_side") {
    return (
      <g>
        <circle cx="50" cy="22" r="11" fill={FIGURE} />
        {/* nariz indica para onde está virado */}
        <path d="M60 20 L65 24 L60 26 Z" fill={FIGURE} />
        <rect x="47" y="31" width="6" height="8" rx="2" fill={FIGURE} />
        <path
          d="M43 40 Q55 37 58 50 L57 68 Q60 84 57 97 L44 97 Q42 84 44 68 Z"
          fill={FIGURE}
        />
        <line x1="50" y1="43" x2="51" y2="92" stroke={FIGURE} strokeWidth="7" strokeLinecap="round" opacity="0.75" />
        <line x1="48" y1="96" x2="47" y2="180" stroke={FIGURE} strokeWidth="9" strokeLinecap="round" />
        <line x1="53" y1="96" x2="54" y2="180" stroke={FIGURE} strokeWidth="9" strokeLinecap="round" opacity="0.8" />
        <path d="M47 181 L58 181" stroke={FIGURE} strokeWidth="5" strokeLinecap="round" />
      </g>
    );
  }
  const back = pose === "photo_back";
  return (
    <g>
      <circle cx="50" cy="22" r="11" fill={FIGURE} />
      {back && <circle cx="50" cy="10" r="4.5" fill={FIGURE} />}
      <rect x="46" y="31" width="8" height="8" rx="2" fill={FIGURE} />
      <path
        d="M37 40 Q50 36 63 40 L64 68 Q59 82 63 97 L37 97 Q41 82 36 68 Z"
        fill={FIGURE}
      />
      {back && (
        <line x1="50" y1="42" x2="50" y2="94" stroke="white" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.7" />
      )}
      {/* braços levemente afastados do tronco */}
      <line x1="38" y1="43" x2="25" y2="92" stroke={FIGURE} strokeWidth="7" strokeLinecap="round" />
      <line x1="62" y1="43" x2="75" y2="92" stroke={FIGURE} strokeWidth="7" strokeLinecap="round" />
      {/* pés na largura do quadril */}
      <line x1="44" y1="96" x2="42" y2="180" stroke={FIGURE} strokeWidth="9" strokeLinecap="round" />
      <line x1="56" y1="96" x2="58" y2="180" stroke={FIGURE} strokeWidth="9" strokeLinecap="round" />
    </g>
  );
}

/** Figura de uma pose (frente, lado ou costas) com a linha da cintura marcada. */
export function PoseIllustration({
  pose,
  className,
}: {
  pose: Pose;
  className?: string;
}) {
  const label =
    pose === "photo_front"
      ? "Modelo de foto de frente: corpo inteiro, braços levemente afastados, pés na largura do quadril"
      : pose === "photo_side"
        ? "Modelo de foto de lado: totalmente de perfil, braços ao longo do corpo"
        : "Modelo de foto de costas: mesma pose da foto de frente";
  return (
    <svg viewBox="0 0 100 192" role="img" aria-label={label} className={className}>
      {/* moldura do enquadramento: cabeça e pés dentro da foto */}
      <rect x="4" y="2" width="92" height="188" rx="8" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="4 4" />
      <g className="text-wine-900/80">
        <Figure pose={pose} />
      </g>
      <line x1="10" y1="72" x2="90" y2="72" stroke="#b45309" strokeWidth="1" strokeDasharray="3 2" />
      <text x="88" y="69" textAnchor="end" fontSize="7" fill="#b45309">cintura</text>
    </svg>
  );
}

/** Cena de montagem: celular apoiado na altura da cintura, a 2–3 m, parede lisa. */
export function PhotoSetupIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 150"
      role="img"
      aria-label="Como posicionar o celular: apoiado na vertical, na altura da cintura, a 2 a 3 metros, com parede lisa atrás"
      className={className}
    >
      {/* parede e chão */}
      <rect x="196" y="6" width="58" height="128" rx="4" fill="currentColor" opacity="0.06" />
      <text x="225" y="18" textAnchor="middle" fontSize="8" fill="currentColor" opacity="0.6">parede lisa</text>
      <line x1="6" y1="134" x2="254" y2="134" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />

      {/* pessoa (de frente), escala reduzida */}
      <g transform="translate(196 38) scale(0.5)" className="text-wine-900/80">
        <Figure pose="photo_front" />
      </g>

      {/* tripé + celular na vertical */}
      <line x1="40" y1="86" x2="30" y2="134" stroke="currentColor" strokeWidth="2" opacity="0.6" />
      <line x1="40" y1="86" x2="50" y2="134" stroke="currentColor" strokeWidth="2" opacity="0.6" />
      <line x1="40" y1="86" x2="40" y2="134" stroke="currentColor" strokeWidth="2" opacity="0.6" />
      <rect x="34" y="66" width="12" height="22" rx="2.5" fill="currentColor" className="text-wine-900" />
      <circle cx="40" cy="70" r="1.6" fill="white" />

      {/* altura da cintura */}
      <line x1="46" y1="74" x2="226" y2="74" stroke="#b45309" strokeWidth="1" strokeDasharray="4 3" />
      <text x="120" y="70" textAnchor="middle" fontSize="8" fill="#b45309">celular na altura da cintura, sem inclinar</text>

      {/* distância */}
      <line x1="44" y1="144" x2="212" y2="144" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <path d="M44 144 l6 -3 v6 Z M212 144 l-6 -3 v6 Z" fill="currentColor" opacity="0.7" />
      <rect x="104" y="138" width="50" height="11" rx="3" fill="white" />
      <text x="129" y="146.5" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="currentColor">2 a 3 metros</text>
    </svg>
  );
}
