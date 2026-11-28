/**
 * Hand-drawn pencil-style animated stick-figure university student
 * walking naturally with a backpack and holding a laptop with both hands.
 */
export function StudentWalkAnimation({ caption }: { caption?: string }) {
  return (
    <div className="w-full flex flex-col items-center justify-center py-1 select-none pointer-events-none">
      <style>{`
        @keyframes pk-walk-bob {
          0%, 50%, 100% { transform: translateY(0px); }
          25%, 75% { transform: translateY(2px); }
        }
        @keyframes pk-thigh-a {
          0%   { transform: rotate(-28deg); }
          25%  { transform: rotate(-4deg); }
          50%  { transform: rotate(24deg); }
          75%  { transform: rotate(2deg); }
          100% { transform: rotate(-28deg); }
        }
        @keyframes pk-shin-a {
          0%   { transform: rotate(8deg); }
          25%  { transform: rotate(6deg); }
          50%  { transform: rotate(22deg); }
          75%  { transform: rotate(48deg); }
          100% { transform: rotate(8deg); }
        }
        @keyframes pk-thigh-b {
          0%   { transform: rotate(24deg); }
          25%  { transform: rotate(2deg); }
          50%  { transform: rotate(-28deg); }
          75%  { transform: rotate(-4deg); }
          100% { transform: rotate(24deg); }
        }
        @keyframes pk-shin-b {
          0%   { transform: rotate(22deg); }
          25%  { transform: rotate(48deg); }
          50%  { transform: rotate(8deg); }
          75%  { transform: rotate(6deg); }
          100% { transform: rotate(22deg); }
        }
        @keyframes pk-ground-scroll {
          0% { transform: translateX(0px); }
          100% { transform: translateX(-64px); }
        }
        .pk-walk-bob { animation: pk-walk-bob 0.85s ease-in-out infinite; }
        .pk-thigh-a { transform-origin: 98px 42px; animation: pk-thigh-a 0.85s linear infinite; }
        .pk-shin-a  { transform-origin: 98px 51px; animation: pk-shin-a 0.85s linear infinite; }
        .pk-thigh-b { transform-origin: 98px 42px; animation: pk-thigh-b 0.85s linear infinite; }
        .pk-shin-b  { transform-origin: 98px 51px; animation: pk-shin-b 0.85s linear infinite; }
        .pk-ground-scroll { animation: pk-ground-scroll 0.85s linear infinite; }
      `}</style>

      <svg
        viewBox="0 0 220 70"
        className="w-60 h-[68px] overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="pk-ground-clip">
            <rect x="10" y="60" width="200" height="8" />
          </clipPath>
        </defs>

        {/* Ground line */}
        <line
          x1="12"
          y1="63"
          x2="208"
          y2="63"
          stroke="rgba(226, 232, 240, 0.55)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Scrolling ground dashes */}
        <g clipPath="url(#pk-ground-clip)">
          <g
            className="pk-ground-scroll"
            stroke="rgba(56, 189, 248, 0.65)"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <line x1="18" y1="63" x2="26" y2="63" />
            <line x1="48" y1="63" x2="53" y2="63" />
            <line x1="82" y1="63" x2="90" y2="63" />
            <line x1="112" y1="63" x2="117" y2="63" />
            <line x1="146" y1="63" x2="154" y2="63" />
            <line x1="176" y1="63" x2="181" y2="63" />
            <line x1="210" y1="63" x2="218" y2="63" />
            <line x1="240" y1="63" x2="245" y2="63" />
          </g>
        </g>

        {/* Walking Pencil-Style Student */}
        <g
          className="pk-walk-bob"
          stroke="#f1f5f9"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        >
          {/* Back Leg (2-joint knee bend + oval shoe) */}
          <g className="pk-thigh-b">
            <path d="M98 42 Q99 47 98 51" />
            <g className="pk-shin-b">
              <path d="M98 51 Q97 56 98 60" />
              <ellipse cx="100.5" cy="60.5" rx="3.4" ry="1.8" fill="#050811" />
            </g>
          </g>

          {/* Back Arm reaching forward to hold laptop */}
          <path d="M100 26 Q106 32 114 31" />

          {/* Iconic tilted university backpack + handle, pocket line & straps */}
          <g transform="rotate(-8 93 30)">
            {/* Top carry handle */}
            <path d="M90.5 22 C90.5 19.8 93.5 19.8 93.5 22" stroke="#38bdf8" strokeWidth="1.4" />
            {/* Backpack silhouette */}
            <path
              d="M95.5 22 L90 22 C87.5 22 86.5 24 86.5 26.5 L86.5 34.5 C86.5 36.5 88 38 90 38 L95.5 38 Z"
              fill="rgba(56, 189, 248, 0.2)"
              stroke="#38bdf8"
              strokeWidth="1.6"
            />
            {/* Front pocket zipper line */}
            <path d="M86.5 30.5 L92.5 30.5" stroke="#38bdf8" strokeWidth="1.4" />
          </g>
          {/* Straps connecting backpack to shoulder & waist */}
          <path d="M96 23.5 Q102 23.5 101 29.5 Q100 34 95.5 36" stroke="#38bdf8" strokeWidth="1.4" />

          {/* Slightly curved natural torso leaning forward */}
          <path d="M101 21 Q102 32 98 42" />

          {/* Hand-drawn style Head */}
          <ellipse cx="102" cy="14" rx="5.8" ry="5.5" fill="#050811" stroke="#f8fafc" strokeWidth="2" />

          {/* Front Leg (2-joint knee bend + oval shoe) */}
          <g className="pk-thigh-a">
            <path d="M98 42 Q99 47 98 51" />
            <g className="pk-shin-a">
              <path d="M98 51 Q97 56 98 60" />
              <ellipse cx="100.5" cy="60.5" rx="3.4" ry="1.8" fill="#050811" />
            </g>
          </g>

          {/* Open Laptop held in BOTH hands */}
          <path d="M112 32 L120 32 L123 25" stroke="#38bdf8" strokeWidth="2.1" />
          <line x1="113" y1="32" x2="115" y2="32" stroke="#f8fafc" strokeWidth="2.2" />

          {/* Front Arm reaching forward to hold laptop */}
          <path d="M101 26 Q104 33 113 32" />
        </g>
      </svg>

      {caption && (
        <span className="text-[11px] text-slate-500 tracking-wide mt-0.5">{caption}</span>
      )}
    </div>
  );
}
