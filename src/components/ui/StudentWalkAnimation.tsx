/**
 * Minimalist animated stick-figure university student walking with a backpack and laptop.
 * Lightweight 60fps pure SVG + CSS keyframes (zero external assets).
 */
export function StudentWalkAnimation({ caption }: { caption?: string }) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-2 select-none pointer-events-none">
      <style>{`
        @keyframes pockent-bob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-2.5px); }
        }
        @keyframes pockent-leg-a {
          0%, 100% { transform: rotate(22deg); }
          50% { transform: rotate(-22deg); }
        }
        @keyframes pockent-leg-b {
          0%, 100% { transform: rotate(-22deg); }
          50% { transform: rotate(22deg); }
        }
        @keyframes pockent-arm-swing {
          0%, 100% { transform: rotate(-16deg); }
          50% { transform: rotate(16deg); }
        }
        @keyframes pockent-ground {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-60px); }
        }
        .pk-bob { animation: pockent-bob 0.55s ease-in-out infinite; }
        .pk-leg-a { transform-origin: 100px 44px; animation: pockent-leg-a 0.55s ease-in-out infinite; }
        .pk-leg-b { transform-origin: 100px 44px; animation: pockent-leg-b 0.55s ease-in-out infinite; }
        .pk-arm { transform-origin: 100px 27px; animation: pockent-arm-swing 0.55s ease-in-out infinite; }
        .pk-ground { animation: pockent-ground 0.9s linear infinite; }
      `}</style>

      <svg
        viewBox="0 0 220 68"
        className="w-56 h-16 overflow-visible"
        aria-hidden="true"
      >
        {/* Ground baseline */}
        <line
          x1="10"
          y1="62"
          x2="210"
          y2="62"
          stroke="rgba(148, 163, 184, 0.45)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Scrolling ground dashes */}
        <g clipPath="url(#pk-ground-clip)">
          <defs>
            <clipPath id="pk-ground-clip">
              <rect x="10" y="59" width="200" height="8" />
            </clipPath>
          </defs>
          <g className="pk-ground" stroke="rgba(56, 189, 248, 0.55)" strokeWidth="1.6" strokeLinecap="round">
            <line x1="20" y1="62" x2="30" y2="62" />
            <line x1="56" y1="62" x2="62" y2="62" />
            <line x1="80" y1="62" x2="90" y2="62" />
            <line x1="116" y1="62" x2="122" y2="62" />
            <line x1="140" y1="62" x2="150" y2="62" />
            <line x1="176" y1="62" x2="182" y2="62" />
            <line x1="200" y1="62" x2="210" y2="62" />
            <line x1="236" y1="62" x2="242" y2="62" />
          </g>
        </g>

        {/* Walking Student Figure */}
        <g className="pk-bob" stroke="#e2e8f0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Back Leg */}
          <g className="pk-leg-b" opacity="0.6">
            <path d="M100 44 L95 54 L99 61" />
          </g>

          {/* Back Arm swinging */}
          <g className="pk-arm" opacity="0.6">
            <path d="M100 27 L93 36" />
          </g>

          {/* Backpack on back (left side since walking right) */}
          <rect
            x="90"
            y="24"
            width="8"
            height="14"
            rx="3"
            fill="rgba(56, 189, 248, 0.2)"
            stroke="#38bdf8"
            strokeWidth="1.8"
          />

          {/* Torso */}
          <line x1="100" y1="24" x2="100" y2="44" />

          {/* Head */}
          <circle cx="101" cy="16" r="5.5" fill="#050811" stroke="#f8fafc" strokeWidth="2" />

          {/* Front Leg */}
          <g className="pk-leg-a">
            <path d="M100 44 L105 54 L109 61" />
          </g>

          {/* Front Arm holding Laptop */}
          <path d="M100 27 L107 34 L112 33" />
          {/* Sleek Laptop in hand */}
          <path
            d="M110 34 L118 34 L121 28"
            stroke="#38bdf8"
            strokeWidth="2"
          />
        </g>
      </svg>

      {caption && (
        <span className="text-[11px] text-slate-500 tracking-wide mt-0.5">{caption}</span>
      )}
    </div>
  );
}
