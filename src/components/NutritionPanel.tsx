import React from "react";
import { Info } from "lucide-react";
import { STUDENT_DAILY_TARGETS } from "../shared/nutritionData";
import type { NutritionTotals } from "../shared/types";

interface NutritionPanelProps {
  nutrition: NutritionTotals;
}

export const NutritionPanel: React.FC<NutritionPanelProps> = ({ nutrition }) => {
  const proteinCals = nutrition.protein * 4;
  const carbCals = nutrition.carbs * 4;
  const fatCals = nutrition.fat * 9;
  const macroCalSum = Math.max(1, proteinCals + carbCals + fatCals);

  const pPct = Math.round((proteinCals / macroCalSum) * 100);
  const cPct = Math.round((carbCals / macroCalSum) * 100);
  const fPct = Math.max(0, 100 - pPct - cPct);

  const metrics = [
    {
      label: "Protein",
      value: `${nutrition.protein}g`,
      pct: Math.min(100, Math.round((nutrition.protein / STUDENT_DAILY_TARGETS.protein) * 100)),
      barColor: "bg-[#1BA672]",
    },
    {
      label: "Carbohydrates",
      value: `${nutrition.carbs}g`,
      pct: Math.min(100, Math.round((nutrition.carbs / STUDENT_DAILY_TARGETS.carbs) * 100)),
      barColor: "bg-[#FC8019]",
    },
    {
      label: "Fats",
      value: `${nutrition.fat}g`,
      pct: Math.min(100, Math.round((nutrition.fat / STUDENT_DAILY_TARGETS.fat) * 100)),
      barColor: "bg-[#D97706]",
    },
    {
      label: "Dietary Fibre",
      value: `${nutrition.fibre}g`,
      pct: Math.min(100, Math.round((nutrition.fibre / STUDENT_DAILY_TARGETS.fibre) * 100)),
      barColor: "bg-[#0284C7]",
    },
    {
      label: "Dietary Iron",
      value: `${nutrition.iron}mg`,
      pct: Math.min(100, Math.round((nutrition.iron / STUDENT_DAILY_TARGETS.iron) * 100)),
      barColor: "bg-[#E11D48]",
    },
  ];

  // SVG Ring for single-meal 650 kcal benchmark
  const calRatio = Math.min(1, nutrition.calories / 650);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - calRatio);

  const vitCPct = Math.min(
    100,
    Math.round((nutrition.vitamin_c / STUDENT_DAILY_TARGETS.vitamin_c) * 100)
  );
  const calciumPct = Math.min(
    100,
    Math.round((nutrition.calcium / STUDENT_DAILY_TARGETS.calcium) * 100)
  );

  return (
    <section
      aria-label="Live Nutrition Dashboard"
      className="bg-white rounded-2xl border border-[#282C3F]/8 p-5 sm:p-6 space-y-5"
    >
      {/* Top Summary: Calorie Ring + Macro Calorie Distribution */}
      <div className="flex items-center gap-4">
        <div className="relative w-24 h-24 shrink-0">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r={radius} stroke="#FFF0E2" strokeWidth="8" fill="none" />
            <circle
              cx="48"
              cy="48"
              r={radius}
              stroke="#FC8019"
              strokeWidth="8"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono tabular-nums text-lg font-semibold text-[#282C3F] leading-none">
              {Math.round(nutrition.calories)}
            </span>
            <span className="text-[11px] text-[#636778] mt-0.5">est. kcal</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#282C3F]">
              Nutrition Dashboard
            </h3>
            <p className="text-xs text-[#636778] mt-0.5 font-mono tabular-nums">
              <span className="text-[#1BA672] font-semibold">{pPct}% P</span>
              <span className="mx-1.5 text-[#282C3F]/30">·</span>
              <span className="text-[#FC8019] font-semibold">{cPct}% C</span>
              <span className="mx-1.5 text-[#282C3F]/30">·</span>
              <span className="text-[#D97706] font-semibold">{fPct}% F</span>
            </p>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden flex bg-[#FFF0E2]">
            <div style={{ width: `${pPct}%` }} className="bg-[#1BA672] transition-all duration-300" />
            <div style={{ width: `${cPct}%` }} className="bg-[#FC8019] transition-all duration-300" />
            <div style={{ width: `${fPct}%` }} className="bg-[#D97706] transition-all duration-300" />
          </div>
          <p className="text-[11px] text-[#636778]">
            Compared against student daily reference targets
          </p>
        </div>
      </div>

      {/* Macro & Iron Progress Bars */}
      <div className="space-y-3">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-[#282C3F]">{m.label}</span>
              <span className="font-mono tabular-nums text-[#636778]">
                <strong className="text-[#282C3F] font-semibold">{m.value}</strong> · {m.pct}% RDA
              </span>
            </div>
            <div className="w-full h-2 bg-[#FFF0E2] rounded-full overflow-hidden">
              <div
                style={{ width: `${m.pct}%` }}
                className={`h-full rounded-full transition-all duration-300 ${m.barColor}`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Micronutrient Row */}
      <div className="grid grid-cols-2 divide-x divide-[#282C3F]/10 border-t border-[#282C3F]/8 pt-4">
        <div className="pr-3">
          <div className="text-[11px] text-[#636778]">Vitamin C (Iron Absorption)</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-[#282C3F] mt-0.5">
            {nutrition.vitamin_c}mg{" "}
            <span className="text-xs font-normal text-[#1BA672]">({vitCPct}% RDA)</span>
          </div>
        </div>
        <div className="pl-4">
          <div className="text-[11px] text-[#636778]">Calcium</div>
          <div className="font-mono tabular-nums text-sm font-semibold text-[#282C3F] mt-0.5">
            {nutrition.calcium}mg{" "}
            <span className="text-xs font-normal text-[#636778]">({calciumPct}% RDA)</span>
          </div>
        </div>
      </div>

      {/* Transparent Estimate Note */}
      <div className="flex items-start gap-2.5 bg-[#FFF9F3] rounded-xl p-3 text-[11px] text-[#636778] leading-relaxed">
        <Info className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
        <span>
          Nutritional values are estimates calculated from standard serving weights and light-oil
          cooking assumptions, and may vary slightly with preparation.
        </span>
      </div>
    </section>
  );
};
