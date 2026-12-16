import React, { useState } from "react";
import { Search } from "lucide-react";
import type { PresetBowl } from "../shared/types";
import { BowlCard } from "../components/BowlCard";

interface CatalogPageProps {
  bowls: PresetBowl[];
  onAddToCart: (bowl: PresetBowl) => void;
  onCustomiseBowl: (bowl: PresetBowl) => void;
}

const FILTERS = ["All", "Under ₹110", "High Protein", "Iron Boost", "100% Veg"] as const;

export const CatalogPage: React.FC<CatalogPageProps> = ({
  bowls,
  onAddToCart,
  onCustomiseBowl,
}) => {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<(typeof FILTERS)[number]>("All");

  const filtered = bowls.filter((b) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      b.name.toLowerCase().includes(q) ||
      b.category_tag.toLowerCase().includes(q) ||
      b.description.toLowerCase().includes(q) ||
      b.ingredients.some((i) => i.name.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (activeFilter === "Under ₹110") return b.price <= 110;
    if (activeFilter === "High Protein") return b.nutrition.protein >= 18;
    if (activeFilter === "Iron Boost") return b.nutrition.iron >= 4.5;
    if (activeFilter === "100% Veg") return b.is_veg;
    return true;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#FC8019]">Curated Student Menu</p>
          <h1 className="font-display text-3xl font-bold text-[#282C3F] mt-1">
            Affordable Recommended Bowls
          </h1>
          <p className="text-sm text-[#636778] mt-1">
            Every bowl lists exact ingredients, rupee cost, and estimated macro and micronutrient totals.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#636778] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search paneer, spinach, millet..."
            aria-label="Search bowls"
            className="w-full bg-white border border-[#282C3F]/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#282C3F] placeholder:text-[#636778]/70 focus:border-[#FC8019]"
          />
        </div>
      </div>

      {/* Interactive Filter Segmented Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#282C3F]/8 rounded-xl w-fit">
        {FILTERS.map((f) => {
          const active = activeFilter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                active
                  ? "bg-[#FC8019] text-white"
                  : "text-[#636778] hover:text-[#282C3F] hover:bg-[#FFF9F3]"
              }`}
            >
              {f}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-12 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#282C3F]">No bowls match that filter</p>
          <p className="text-sm text-[#636778]">
            Clear your search or try building your exact bowl in the Custom Bowl Builder.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((bowl) => (
            <BowlCard
              key={bowl.id}
              bowl={bowl}
              onAddToCart={onAddToCart}
              onCustomise={onCustomiseBowl}
            />
          ))}
        </div>
      )}
    </div>
  );
};
