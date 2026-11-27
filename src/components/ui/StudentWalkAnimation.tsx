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

          {/* Simple, small university backpack with slight gap + 2 shoulder straps */}
          <path
            d="M96.5 24 C89.5 24 88.5 27 88.5 32 C88.5 35 90.5 36 95.5 36 Z"
            fill="rgba(56, 189, 248, 0.16)"
            stroke="#38bdf8"
            strokeWidth="1.7"
          />
          <path
            d="M96 24.5 Q102.5 24 102 30 Q100.5 34.5 95.5 35.5"
            stroke="#38bdf8"
            strokeWidth="1.4"
          />
          <path
            d="M95.5 25.5 Q100.5 25 100 30 Q99 34 95 35"
            stroke="#38bdf8"
            strokeWidth="1.2"
            opacity="0.75"
          />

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
