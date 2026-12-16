import React from "react";

interface BowlIllustrationProps {
  variant?: "sprouts" | "egg_millet" | "custom";
  title?: string;
}

export const BowlIllustration: React.FC<BowlIllustrationProps> = ({
  variant = "sprouts",
  title = "StudyBowl",
}) => {
  const isEgg = variant === "egg_millet";
  const isCustom = variant === "custom";

  return (
    <div
      className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FFF3E6] via-[#FFE9D2] to-[#FCE2C7] relative overflow-hidden"
      role="img"
      aria-label={title}
    >
      {/* Subtle geometric kitchen tile pattern */}
      <svg
        viewBox="0 0 400 300"
        className="w-full h-full max-w-[360px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Warm tabletop shadow */}
        <ellipse cx="200" cy="186" rx="118" ry="86" fill="#282C3F" fillOpacity="0.08" />

        {/* Ceramic bowl outer rim */}
        <circle
          cx="200"
          cy="152"
          r="102"
          fill={isEgg ? "#282C3F" : "#FFFFFF"}
          stroke="#282C3F"
          strokeOpacity="0.12"
          strokeWidth="3"
        />
        {/* Inner bowl surface */}
        <circle cx="200" cy="152" r="90" fill="#FFF9F3" />

        {/* Base grain quadrant (jeera rice or foxtail millet) */}
        <path
          d="M200 152 L114 152 A86 86 0 0 0 200 238 Z"
          fill={isEgg ? "#F3D382" : "#F6EFE3"}
        />
        <path
          d="M200 152 L200 238 A86 86 0 0 0 278 188 Z"
          fill={isEgg ? "#EBC66E" : "#EFE6D5"}
        />
        {/* Subtle grain specks */}
        <circle cx="155" cy="182" r="2.5" fill="#C49A52" fillOpacity="0.55" />
        <circle cx="172" cy="204" r="2.5" fill="#C49A52" fillOpacity="0.55" />
        <circle cx="188" cy="192" r="2" fill="#C49A52" fillOpacity="0.55" />
        <circle cx="218" cy="210" r="2.5" fill="#C49A52" fillOpacity="0.55" />
        <circle cx="238" cy="195" r="2" fill="#C49A52" fillOpacity="0.55" />

        {/* Leafy greens / cucumber quadrant */}
        <path
          d="M200 152 L114 152 A86 86 0 0 1 200 66 Z"
          fill={isEgg ? "#2F7D4E" : "#3AA76D"}
          fillOpacity="0.9"
        />
        <ellipse cx="162" cy="112" rx="18" ry="11" transform="rotate(-25 162 112)" fill="#4EC182" />
        <ellipse cx="145" cy="134" rx="15" ry="9" transform="rotate(-12 145 134)" fill="#246B43" />
        {!isEgg && (
          <>
            <circle cx="178" cy="128" r="9" fill="#E85A3F" />
            <circle cx="156" cy="144" r="7" fill="#E85A3F" />
          </>
        )}

        {/* Protein quadrant */}
        {isEgg ? (
          <g>
            {/* Two sliced herb-peppered boiled eggs */}
            <ellipse cx="238" cy="116" rx="28" ry="22" transform="rotate(20 238 116)" fill="#FFFFFF" stroke="#E5DDD2" strokeWidth="2" />
            <circle cx="240" cy="117" r="12" fill="#FC9E19" />
            <ellipse cx="256" cy="158" rx="26" ry="20" transform="rotate(-15 256 158)" fill="#FFFFFF" stroke="#E5DDD2" strokeWidth="2" />
            <circle cx="254" cy="159" r="11" fill="#FC9E19" />
            {/* Pepper flecks */}
            <circle cx="236" cy="113" r="1.4" fill="#282C3F" />
            <circle cx="245" cy="121" r="1.4" fill="#282C3F" />
            <circle cx="252" cy="156" r="1.4" fill="#282C3F" />
          </g>
        ) : (
          <g>
            {/* Sprouts & roasted masala peanuts */}
            <circle cx="232" cy="108" r="10" fill="#89B449" />
            <circle cx="250" cy="122" r="10" fill="#77A33A" />
            <circle cx="222" cy="126" r="9" fill="#9BC45B" />
            <circle cx="242" cy="142" r="10" fill="#89B449" />
            <circle cx="264" cy="140" r="9" fill="#77A33A" />
            <ellipse cx="252" cy="172" rx="11" ry="7" transform="rotate(25 252 172)" fill="#C96F28" />
            <ellipse cx="234" cy="182" rx="10" ry="6.5" transform="rotate(-18 234 182)" fill="#D87D32" />
            <ellipse cx="268" cy="162" rx="9" ry="6" transform="rotate(40 268 162)" fill="#B85F1E" />
          </g>
        )}

        {/* Center dressing / lime wedge */}
        <path
          d="M196 142 L224 148 A26 26 0 0 1 200 174 Z"
          fill="#A8D64D"
          stroke="#6FA126"
          strokeWidth="2.5"
        />
        {isCustom && (
          <circle cx="195" cy="152" r="18" fill="#FC8019" fillOpacity="0.92" />
        )}
      </svg>
    </div>
  );
};
