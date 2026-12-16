import React, { useState } from "react";
import { ArrowRight, ChefHat, Sparkles } from "lucide-react";
import { HERO_IMAGE_URL } from "../shared/nutritionData";
import type {
  DietaryPref,
  MealPlanItem,
  NutritionGoal,
  PlannerSettings,
  PresetBowl,
  RecommendationResponse,
} from "../shared/types";
import { BowlCard } from "../components/BowlCard";
import type { ActiveTab } from "../components/Navbar";

interface DashboardPageProps {
  presetBowls: PresetBowl[];
  mealPlans: MealPlanItem[];
  plannerSettings: PlannerSettings;
  onNavigate: (tab: ActiveTab) => void;
  onAddToCart: (bowl: PresetBowl) => void;
  onCustomiseBowl: (bowl: PresetBowl) => void;
  onFetchRecommendations: (payload: {
    budget: number;
    dietary_pref: DietaryPref;
    goal: NutritionGoal;
    food_prefs: string;
  }) => Promise<RecommendationResponse>;
  onOpenBowlBuddy: () => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  presetBowls,
  mealPlans,
  plannerSettings,
  onNavigate,
  onAddToCart,
  onCustomiseBowl,
  onFetchRecommendations,
  onOpenBowlBuddy,
}) => {
  const [budget, setBudget] = useState(125);
  const [dietaryPref, setDietaryPref] = useState<DietaryPref>("veg");
  const [goal, setGoal] = useState<NutritionGoal>("protein");
  const [foodPrefs, setFoodPrefs] = useState("");
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [recResult, setRecResult] = useState<RecommendationResponse | null>(null);
  const [recError, setRecError] = useState("");
  const [heroImgError, setHeroImgError] = useState(false);

  const activePlans = mealPlans.filter((m) => m.status === "active");
  const activeWeeklySpend = activePlans.reduce((sum, m) => sum + m.price, 0);
  const avgBowlCost =
    activePlans.length > 0 ? Math.round(activeWeeklySpend / activePlans.length) : 0;

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingRecs(true);
    setRecError("");
    try {
      const res = await onFetchRecommendations({
        budget,
        dietary_pref: dietaryPref,
        goal,
        food_prefs: foodPrefs,
      });
      setRecResult(res);
    } catch (err) {
      setRecError(err instanceof Error ? err.message : "Could not load recommendations.");
    } finally {
      setLoadingRecs(false);
    }
  };

  const affordablePicks = presetBowls.filter((b) => b.price <= 115).slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Section 1: Editorial Split Hero + Full-Width Weekly Metric Strip */}
      <section className="space-y-6">
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Narrative */}
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#282C3F]/8 p-7 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <p className="text-xs font-medium text-[#636778]">
                Swiggy StudyBowl · {greeting}, Aarav
                {plannerSettings.exam_mode ? " · Exam Week Mode" : ""}
              </p>

              <h1 className="font-display text-4xl sm:text-[2.75rem] font-extrabold tracking-tight text-[#282C3F] leading-[1.08] [text-wrap:balance]">
                Eat better. Spend smarter.{" "}
                <span className="text-[#FC8019]">Study stronger.</span>
              </h1>

              <p className="text-[15px] text-[#636778] leading-relaxed max-w-xl">
                Balanced grain bowls built around campus budgets and exam hours. Customise every
                scoop with transparent protein, iron, and fibre estimates, or automate your weekly
                meals.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate("builder")}
                className="inline-flex items-center gap-2 bg-[#FC8019] hover:bg-[#E26B0B] text-white font-semibold text-sm px-6 py-3 rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <ChefHat className="w-4 h-4" />
                Build Custom Bowl
              </button>
              <button
                type="button"
                onClick={onOpenBowlBuddy}
                className="inline-flex items-center gap-2 bg-[#FFF0E2] hover:bg-[#FFE2C7] text-[#282C3F] font-semibold text-sm px-5 py-3 rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#FC8019]" />
                Ask BowlBuddy AI
              </button>
              <button
                type="button"
                onClick={() => onNavigate("planner")}
                className="text-sm font-semibold text-[#282C3F] hover:text-[#FC8019] px-2 py-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                Weekly Planner →
              </button>
            </div>
          </div>

          {/* Right Hero Photography */}
          <div className="lg:col-span-6 rounded-3xl overflow-hidden bg-[#FFF0E2] border border-[#282C3F]/8 min-h-[280px]">
            {!heroImgError ? (
              <img
                src={HERO_IMAGE_URL}
                alt="Freshly prepared Swiggy StudyBowl grain bowls with grilled paneer, chickpeas, spinach, and roasted carrots on a sunlit study desk"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 text-center">
                <p className="font-display text-2xl font-bold text-[#282C3F]">
                  Freshly cooked student grain bowls
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column Study Week Summary Strip */}
        <div className="bg-white rounded-2xl border border-[#282C3F]/8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#282C3F]/8">
          <div className="p-5">
            <div className="text-xs text-[#636778]">Scheduled Weekly Spend</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#282C3F] mt-1">
              ₹{activeWeeklySpend}
              <span className="text-xs font-sans font-normal text-[#636778] ml-1.5">
                / ₹{plannerSettings.weekly_budget} cap
              </span>
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-[#636778]">Active Recurring Bowls</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#282C3F] mt-1">
              {activePlans.length}
              <span className="text-xs font-sans font-normal text-[#636778] ml-1.5">
                this week
              </span>
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-[#636778]">Average Bowl Cost</div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#1BA672] mt-1">
              ₹{avgBowlCost}
              <span className="text-xs font-sans font-normal text-[#636778] ml-1.5">
                per meal
              </span>
            </div>
          </div>
          <div className="p-5 flex items-center justify-between gap-2">
            <div>
              <div className="text-xs text-[#636778]">Daily Budget Goal</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#282C3F] mt-1">
                ₹{plannerSettings.daily_budget}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("planner")}
              className="text-xs font-semibold text-[#FC8019] hover:underline whitespace-nowrap cursor-pointer"
            >
              Adjust
            </button>
          </div>
        </div>
      </section>

      {/* Section 2: AI Meal Recommendation Engine */}
      <section className="bg-white rounded-3xl border border-[#282C3F]/8 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#FC8019]">AI Meal Matcher</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#282C3F] mt-1 [text-wrap:balance]">
              Find bowls matched to your budget and nutrition goal
            </h2>
          </div>
          <p className="text-xs text-[#636778]">
            Grounded in StudyBowl ingredient prices and serving estimates
          </p>
        </div>

        <form
          onSubmit={handleRecommend}
          className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="budget-slider" className="text-xs font-semibold text-[#282C3F]">
                Max Budget
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#FC8019]">
                ₹{budget}
              </span>
            </div>
            <input
              id="budget-slider"
              type="range"
              min={70}
              max={190}
              step={5}
              value={budget}
              onChange={(e) => setBudget(Number(e.target.value))}
              className="w-full accent-[#FC8019] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-[#636778] mt-1">
              <span>₹70</span>
              <span>₹190</span>
            </div>
          </div>

          <div>
            <label htmlFor="diet-select" className="block text-xs font-semibold text-[#282C3F] mb-1.5">
              Dietary Preference
            </label>
            <select
              id="diet-select"
              value={dietaryPref}
              onChange={(e) => setDietaryPref(e.target.value as DietaryPref)}
              className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#282C3F] focus:border-[#FC8019]"
            >
              <option value="all">All (Veg &amp; Egg)</option>
              <option value="veg">100% Vegetarian</option>
              <option value="vegan">Plant-Based / Vegan</option>
            </select>
          </div>

          <div>
            <label htmlFor="goal-select" className="block text-xs font-semibold text-[#282C3F] mb-1.5">
              Nutrition Goal
            </label>
            <select
              id="goal-select"
              value={goal}
              onChange={(e) => setGoal(e.target.value as NutritionGoal)}
              className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#282C3F] focus:border-[#FC8019]"
            >
              <option value="protein">Protein-Rich Meals</option>
              <option value="iron">Iron-Rich &amp; Focus</option>
              <option value="balanced">Balanced Nutrition</option>
              <option value="fibre">High-Fibre &amp; Light</option>
              <option value="exam_focus">Exam Week Brain Fuel</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-input" className="block text-xs font-semibold text-[#282C3F] mb-1.5">
              Food Preferences
            </label>
            <input
              id="pref-input"
              type="text"
              value={foodPrefs}
              onChange={(e) => setFoodPrefs(e.target.value)}
              placeholder="paneer, millet, rajma..."
              className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm text-[#282C3F] placeholder:text-[#636778]/70 focus:border-[#FC8019]"
            />
          </div>

          <button
            type="submit"
            disabled={loadingRecs}
            className="w-full py-2.5 px-5 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white font-semibold text-sm transition-colors duration-150 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {loadingRecs ? "Matching..." : "Recommend Bowls"}
          </button>
        </form>

        {recError && (
          <p role="alert" className="text-sm font-medium text-rose-700">
            {recError}
          </p>
        )}

        {recResult && (
          <div className="pt-6 border-t border-[#282C3F]/8 space-y-5">
            <p className="text-sm font-medium text-[#282C3F]">{recResult.summary}</p>
            <div className="grid md:grid-cols-3 gap-6">
              {recResult.recommendations.map((rec) => (
                <BowlCard
                  key={rec.bowl.id}
                  bowl={rec.bowl}
                  whyRecommended={rec.why_recommended}
                  onAddToCart={onAddToCart}
                  onCustomise={onCustomiseBowl}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Section 3: Affordable Campus Picks */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#1BA672]">Student Favourites</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#282C3F] mt-1">
              Everyday Nutrition Under ₹115
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("catalog")}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#FC8019] hover:underline whitespace-nowrap cursor-pointer"
          >
            Explore all {presetBowls.length} bowls
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {affordablePicks.map((bowl) => (
            <BowlCard
              key={bowl.id}
              bowl={bowl}
              onAddToCart={onAddToCart}
              onCustomise={onCustomiseBowl}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
