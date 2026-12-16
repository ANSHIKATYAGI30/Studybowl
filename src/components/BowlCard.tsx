import React, { useState } from "react";
import { Plus, SlidersHorizontal } from "lucide-react";
import type { PresetBowl } from "../shared/types";
import { BowlIllustration } from "./BowlIllustration";

interface BowlCardProps {
  bowl: PresetBowl;
  onAddToCart: (bowl: PresetBowl) => void;
  onCustomise: (bowl: PresetBowl) => void;
  whyRecommended?: string;
}

export const BowlCard: React.FC<BowlCardProps> = ({
  bowl,
  onAddToCart,
  onCustomise,
  whyRecommended,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="bg-white rounded-2xl border border-[#282C3F]/8 overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-12px_rgba(40,44,63,0.14)]">
      <div>
        {/* 4:3 Visual Frame */}
        <div className="relative aspect-[4/3] w-full bg-[#FFF0E2] overflow-hidden">
          {bowl.image_url && !imgFailed ? (
            <img
              src={bowl.image_url}
              alt={bowl.name}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
            />
          ) : (
            <BowlIllustration
              variant={bowl.illustration_variant || "sprouts"}
              title={bowl.name}
            />
          )}
        </div>

        {/* Card Content */}
        <div className="p-5 space-y-3">
          {/* Quiet unboxed metadata kicker */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#636778]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                title={bowl.is_veg ? "Vegetarian" : "Contains Egg"}
                className={`w-3.5 h-3.5 rounded-[3px] border-[1.5px] inline-flex items-center justify-center shrink-0 ${
                  bowl.is_veg ? "border-[#1BA672]" : "border-[#B45309]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    bowl.is_veg ? "bg-[#1BA672]" : "bg-[#B45309]"
                  }`}
                />
              </span>
              <span className="truncate font-medium text-[#282C3F]/80">
                {bowl.category_tag}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{bowl.prep_time_mins} min</span>
            </div>
            <span className="font-mono tabular-nums text-base font-semibold text-[#282C3F] shrink-0">
              ₹{bowl.price}
            </span>
          </div>

          {/* Title & Tagline */}
          <div>
            <h3 className="font-display text-lg font-bold text-[#282C3F] leading-snug">
              {bowl.name}
            </h3>
            <p className="text-sm text-[#636778] mt-1 line-clamp-2 leading-relaxed">
              {bowl.tagline}
            </p>
          </div>

          {/* Optional AI Match Rationale */}
          {whyRecommended && (
            <div className="rounded-xl bg-[#FFF4E9] p-3 text-xs text-[#282C3F] leading-relaxed">
              <span className="font-semibold text-[#FC8019]">Why it fits: </span>
              {whyRecommended}
            </div>
          )}

          {/* Unboxed Tabular Nutrition Strip */}
          <div className="grid grid-cols-4 divide-x divide-[#282C3F]/10 border-y border-[#282C3F]/8 py-2.5 text-center">
            <div className="px-1">
              <div className="text-[11px] text-[#636778]">Calories</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-[#282C3F] mt-0.5">
                {Math.round(bowl.nutrition.calories)}
              </div>
            </div>
            <div className="px-1">
              <div className="text-[11px] text-[#636778]">Protein</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-[#1BA672] mt-0.5">
                {bowl.nutrition.protein}g
              </div>
            </div>
            <div className="px-1">
              <div className="text-[11px] text-[#636778]">Iron</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-[#FC8019] mt-0.5">
                {bowl.nutrition.iron}mg
              </div>
            </div>
            <div className="px-1">
              <div className="text-[11px] text-[#636778]">Fibre</div>
              <div className="font-mono tabular-nums text-xs font-semibold text-[#282C3F] mt-0.5">
                {bowl.nutrition.fibre}g
              </div>
            </div>
          </div>

          {/* Ingredient List */}
          <p className="text-xs text-[#636778] line-clamp-2 leading-relaxed">
            <span className="font-medium text-[#282C3F]">Inside: </span>
            {bowl.ingredients.map((i) => i.name).join(", ")}
          </p>
        </div>
      </div>

      {/* Action Footer */}
      <div className="px-5 pb-5 pt-1 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onCustomise(bowl)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[#282C3F]/15 hover:border-[#FC8019] hover:text-[#FC8019] text-[#282C3F] text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          Customise
        </button>
        <button
          type="button"
          onClick={() => onAddToCart(bowl)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add ₹{bowl.price}
        </button>
      </div>
    </article>
  );
};
