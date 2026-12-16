import React, { useState } from "react";
import {
  BookmarkPlus,
  Check,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { computeNutrition } from "../shared/nutritionData";
import type { Ingredient, IngredientCategory, SavedCustomBowl } from "../shared/types";
import { NutritionPanel } from "../components/NutritionPanel";

interface BuilderPageProps {
  ingredients: Ingredient[];
  selectedIds: string[];
  savedBowls: SavedCustomBowl[];
  onToggleIngredient: (id: string) => void;
  onSetSelectedIds: (ids: string[]) => void;
  onAddCustomToCart: (name: string, ids: string[]) => void;
  onSaveCustomBowl: (name: string, ids: string[]) => Promise<void>;
  onDeleteSavedBowl: (id: number) => Promise<void>;
  onAskBowlBuddyReview: () => void;
}

const CATEGORIES: { id: IngredientCategory; label: string; hint: string }[] = [
  { id: "base", label: "01. Base", hint: "Grains & slow carbs" },
  { id: "protein", label: "02. Protein", hint: "Satiety & recovery" },
  { id: "vegetables", label: "03. Vegetables", hint: "Iron & vitamins" },
  { id: "extras", label: "04. Extras", hint: "Seeds & dressings" },
];

export const BuilderPage: React.FC<BuilderPageProps> = ({
  ingredients,
  selectedIds,
  savedBowls,
  onToggleIngredient,
  onSetSelectedIds,
  onAddCustomToCart,
  onSaveCustomBowl,
  onDeleteSavedBowl,
  onAskBowlBuddyReview,
}) => {
  const [activeCat, setActiveCat] = useState<IngredientCategory>("base");
  const [bowlName, setBowlName] = useState("My Exam Power Bowl");
  const [saving, setSaving] = useState(false);

  const { totalPrice, nutrition, selectedIngredients, isVeg } = computeNutrition(selectedIds);
  const catIngredients = ingredients.filter((i) => i.category === activeCat);

  const handleSave = async () => {
    if (selectedIds.length === 0 || !bowlName.trim()) return;
    setSaving(true);
    try {
      await onSaveCustomBowl(bowlName.trim(), selectedIds);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#FC8019]">Interactive Customisation</p>
          <h1 className="font-display text-3xl font-bold text-[#282C3F] mt-1">
            Custom Bowl Builder
          </h1>
          <p className="text-sm text-[#636778] mt-1">
            Combine bases, proteins, vegetables, and toppings—totals and nutrients recalculate on
            every tap.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAskBowlBuddyReview}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFF0E2] hover:bg-[#FFE2C7] text-[#282C3F] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FC8019]" />
            Review Bowl with BowlBuddy
          </button>
          <button
            type="button"
            onClick={() => onSetSelectedIds([])}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#282C3F]/15 hover:border-[#282C3F]/30 text-xs font-semibold text-[#636778] hover:text-[#282C3F] transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Ingredient Picker */}
        <div className="lg:col-span-7 space-y-6">
          {/* Category Segmented Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CATEGORIES.map((cat) => {
              const active = activeCat === cat.id;
              const count = selectedIngredients.filter((i) => i.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCat(cat.id)}
                  className={`p-3.5 rounded-xl text-left border transition-colors duration-150 cursor-pointer ${
                    active
                      ? "bg-[#282C3F] text-white border-[#282C3F]"
                      : "bg-white text-[#282C3F] border-[#282C3F]/10 hover:border-[#FC8019]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold whitespace-nowrap">{cat.label}</span>
                    {count > 0 && (
                      <span
                        className={`font-mono tabular-nums text-[11px] font-semibold ${
                          active ? "text-[#FC8019]" : "text-[#FC8019]"
                        }`}
                      >
                        ({count})
                      </span>
                    )}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 truncate ${
                      active ? "text-white/70" : "text-[#636778]"
                    }`}
                  >
                    {cat.hint}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Ingredient Grid */}
          <div className="grid sm:grid-cols-2 gap-4">
            {catIngredients.map((ing) => {
              const isSelected = selectedIds.includes(ing.id);
              return (
                <button
                  key={ing.id}
                  type="button"
                  onClick={() => onToggleIngredient(ing.id)}
                  aria-pressed={isSelected}
                  className={`text-left rounded-2xl p-4 border transition-all duration-150 flex flex-col justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? "bg-[#FFF6EC] border-[#FC8019] ring-1 ring-[#FC8019]"
                      : "bg-white border-[#282C3F]/10 hover:border-[#FC8019]/50"
                  }`}
                >
                  <div className="space-y-2.5 w-full">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`mt-1 w-3.5 h-3.5 rounded-[3px] border-[1.5px] inline-flex items-center justify-center shrink-0 ${
                            ing.is_veg ? "border-[#1BA672]" : "border-[#B45309]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ing.is_veg ? "bg-[#1BA672]" : "bg-[#B45309]"
                            }`}
                          />
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-[#282C3F] leading-snug">
                            {ing.name}
                          </h4>
                          <p className="text-[11px] text-[#636778]">
                            {ing.serving_desc} ·{" "}
                            {ing.is_vegan ? "Vegan" : ing.is_veg ? "Vegetarian" : "Eggetarian"}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#282C3F] shrink-0">
                        ₹{ing.price}
                      </span>
                    </div>

                    <p className="text-xs text-[#636778] leading-relaxed">{ing.benefit}</p>

                    {/* Clean unboxed nutrient metrics */}
                    <div className="font-mono tabular-nums text-[11px] text-[#282C3F]/85 pt-2 border-t border-[#282C3F]/8 flex flex-wrap gap-x-2.5 gap-y-1">
                      <span>{ing.calories} kcal</span>
                      <span className="text-[#1BA672] font-semibold">{ing.protein}g P</span>
                      <span className="text-[#FC8019] font-semibold">{ing.iron}mg Fe</span>
                      <span>{ing.fibre}g Fibre</span>
                      <span className="text-[#636778]">{ing.carbs}g C</span>
                    </div>
                  </div>

                  <div className="w-full flex items-center justify-end">
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        isSelected ? "text-[#FC8019]" : "text-[#282C3F]"
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Selected
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5 text-[#FC8019]" /> Add to bowl
                        </>
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Saved Custom Bowls */}
          {savedBowls.length > 0 && (
            <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#282C3F]">
                Saved Custom Bowls
              </h3>
              <div className="divide-y divide-[#282C3F]/8">
                {savedBowls.map((sb) => (
                  <div
                    key={sb.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBowlName(sb.name);
                        onSetSelectedIds(sb.ingredient_ids);
                      }}
                      className="text-left min-w-0 flex-1 group cursor-pointer"
                    >
                      <div className="text-sm font-semibold text-[#282C3F] group-hover:text-[#FC8019] truncate transition-colors">
                        {sb.name}
                      </div>
                      <div className="font-mono tabular-nums text-xs text-[#636778]">
                        ₹{sb.total_price} · {Math.round(sb.nutrition.calories)} kcal ·{" "}
                        {sb.nutrition.protein}g P · {sb.nutrition.iron}mg Fe
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSavedBowl(sb.id)}
                      aria-label={`Delete ${sb.name}`}
                      className="p-2 rounded-lg text-[#636778] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Sticky Purchase Module & Live Nutrition Dashboard */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-5">
          <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label htmlFor="custom-bowl-name" className="block text-[11px] text-[#636778] mb-1">
                  Custom Bowl Name
                </label>
                <input
                  id="custom-bowl-name"
                  type="text"
                  value={bowlName}
                  onChange={(e) => setBowlName(e.target.value)}
                  className="w-full font-display font-bold text-base text-[#282C3F] bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 focus:border-[#FC8019]"
                  placeholder="Name your bowl"
                />
              </div>
              <div className="text-right shrink-0">
                <div className="text-[11px] text-[#636778]">Bowl Total</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#FC8019] mt-0.5">
                  ₹{totalPrice}
                </div>
              </div>
            </div>

            {selectedIngredients.length === 0 ? (
              <div className="py-7 px-4 text-center text-xs text-[#636778] bg-[#FFF9F3] rounded-xl border border-dashed border-[#282C3F]/15">
                Pick a base, protein, vegetables, and toppings from the left to see live pricing
                and nutrition.
              </div>
            ) : (
              <ul className="divide-y divide-[#282C3F]/8 max-h-52 overflow-y-auto pr-1">
                {selectedIngredients.map((ing) => (
                  <li
                    key={ing.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-medium text-[#282C3F] truncate">{ing.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono tabular-nums text-[#636778]">₹{ing.price}</span>
                      <button
                        type="button"
                        onClick={() => onToggleIngredient(ing.id)}
                        aria-label={`Remove ${ing.name}`}
                        className="p-1 text-[#636778] hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between text-xs text-[#636778] pt-1">
              <span>{isVeg ? "Vegetarian bowl" : "Contains egg"}</span>
              <span className="font-mono tabular-nums">
                {selectedIngredients.length} items selected
              </span>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSave}
                disabled={selectedIds.length === 0 || saving}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-[#282C3F]/15 hover:border-[#FC8019] hover:text-[#FC8019] text-[#282C3F] text-xs font-semibold disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookmarkPlus className="w-4 h-4" />
                {saving ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => onAddCustomToCart(bowlName.trim() || "Custom StudyBowl", selectedIds)}
                disabled={selectedIds.length === 0}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white text-sm font-semibold disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Custom Bowl · ₹{totalPrice}
              </button>
            </div>
          </div>

          <NutritionPanel nutrition={nutrition} />
        </div>
      </div>
    </div>
  );
};
