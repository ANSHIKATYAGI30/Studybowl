import React, { useEffect, useState } from "react";
import {
  Check,
  Pause,
  Pencil,
  Play,
  Plus,
  SkipForward,
  Trash2,
  X,
} from "lucide-react";
import type {
  DayOfWeek,
  MealPlanItem,
  MealSlot,
  PlanStatus,
  PlannerSettings,
  PresetBowl,
  SavedCustomBowl,
} from "../shared/types";

interface PlannerPageProps {
  mealPlans: MealPlanItem[];
  settings: PlannerSettings;
  presetBowls: PresetBowl[];
  savedCustomBowls: SavedCustomBowl[];
  onUpdateSettings: (s: PlannerSettings) => Promise<void>;
  onAddPlanItem: (payload: {
    day_of_week: DayOfWeek;
    meal_slot: MealSlot;
    meal_time: string;
    bowl_id: string | null;
    bowl_name: string;
    custom_ingredients: string[];
  }) => Promise<void>;
  onUpdatePlanItem: (id: number, payload: Partial<MealPlanItem>) => Promise<void>;
  onDeletePlanItem: (id: number) => Promise<void>;
  onOrderPlanItem: (plan: MealPlanItem) => void;
}

const DAYS: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const PlannerPage: React.FC<PlannerPageProps> = ({
  mealPlans,
  settings,
  presetBowls,
  savedCustomBowls,
  onUpdateSettings,
  onAddPlanItem,
  onUpdatePlanItem,
  onDeletePlanItem,
  onOrderPlanItem,
}) => {
  const [day, setDay] = useState<DayOfWeek>("Sat");
  const [slot, setSlot] = useState<MealSlot>("Lunch");
  const [mealTime, setMealTime] = useState("13:00");
  const [selectedChoice, setSelectedChoice] = useState(
    presetBowls[0] ? `preset:${presetBowls[0].id}` : ""
  );
  const [weeklyBudget, setWeeklyBudget] = useState(settings.weekly_budget);
  const [dailyBudget, setDailyBudget] = useState(settings.daily_budget);
  const [examMode, setExamMode] = useState(settings.exam_mode);
  const [savingSettings, setSavingSettings] = useState(false);

  // Inline edit state for scheduled item
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTime, setEditTime] = useState("13:00");
  const [editBowlId, setEditBowlId] = useState("");

  useEffect(() => {
    setWeeklyBudget(settings.weekly_budget);
    setDailyBudget(settings.daily_budget);
    setExamMode(settings.exam_mode);
  }, [settings]);

  const activeSpend = mealPlans
    .filter((m) => m.status === "active")
    .reduce((sum, m) => sum + m.price, 0);

  const budgetPct = Math.min(
    100,
    Math.round((activeSpend / Math.max(1, settings.weekly_budget)) * 100)
  );
  const overBudget = activeSpend > settings.weekly_budget;

  const handleAddMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedChoice.startsWith("preset:")) {
      const id = selectedChoice.slice("preset:".length);
      const bowl = presetBowls.find((b) => b.id === id);
      if (!bowl) return;
      await onAddPlanItem({
        day_of_week: day,
        meal_slot: slot,
        meal_time: mealTime,
        bowl_id: bowl.id,
        bowl_name: bowl.name,
        custom_ingredients: [],
      });
    } else if (selectedChoice.startsWith("custom:")) {
      const id = Number(selectedChoice.slice("custom:".length));
      const custom = savedCustomBowls.find((c) => c.id === id);
      if (!custom) return;
      await onAddPlanItem({
        day_of_week: day,
        meal_slot: slot,
        meal_time: mealTime,
        bowl_id: null,
        bowl_name: custom.name,
        custom_ingredients: custom.ingredient_ids,
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        weekly_budget: weeklyBudget,
        daily_budget: dailyBudget,
        exam_mode: examMode,
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleStatus = async (item: MealPlanItem, target: PlanStatus) => {
    const nextStatus: PlanStatus = item.status === target ? "active" : target;
    await onUpdatePlanItem(item.id, { status: nextStatus });
  };

  const startEdit = (item: MealPlanItem) => {
    setEditingId(item.id);
    setEditTime(item.meal_time);
    setEditBowlId(item.bowl_id || presetBowls[0]?.id || "");
  };

  const saveEdit = async (id: number) => {
    await onUpdatePlanItem(id, {
      meal_time: editTime,
      bowl_id: editBowlId || undefined,
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold text-[#FC8019]">Automated Campus Nutrition</p>
        <h1 className="font-display text-3xl font-bold text-[#282C3F] mt-1">
          Recurring Meal Planner
        </h1>
        <p className="text-sm text-[#636778] mt-1">
          Assign bowls across the week, cap your spend, and pause, skip, edit, or cancel any
          delivery in one tap.
        </p>
      </div>

      {/* Top Row: Weekly Budget Controls + Schedule Form */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Budget Card */}
        <form
          onSubmit={handleSaveSettings}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#282C3F]/8 p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#282C3F]">
                Weekly Expenditure
              </h2>
              <span
                className={`text-xs font-semibold ${
                  overBudget ? "text-rose-700" : "text-[#1BA672]"
                }`}
              >
                {overBudget ? "Over weekly cap" : "Within budget"}
              </span>
            </div>

            <div>
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xs text-[#636778]">Estimated Active Weekly Spend</span>
                <span className="font-mono tabular-nums text-lg font-semibold text-[#282C3F]">
                  ₹{activeSpend}{" "}
                  <span className="text-xs font-normal text-[#636778]">
                    / ₹{settings.weekly_budget}
                  </span>
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#FFF0E2] rounded-full overflow-hidden">
                <div
                  style={{ width: `${budgetPct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    overBudget ? "bg-rose-600" : "bg-[#FC8019]"
                  }`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label
                  htmlFor="weekly-budget-input"
                  className="block text-xs font-medium text-[#636778] mb-1"
                >
                  Weekly Cap (₹)
                </label>
                <input
                  id="weekly-budget-input"
                  type="number"
                  min={200}
                  max={5000}
                  value={weeklyBudget}
                  onChange={(e) => setWeeklyBudget(Number(e.target.value))}
                  className="w-full font-mono tabular-nums bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-sm font-semibold text-[#282C3F]"
                />
              </div>
              <div>
                <label
                  htmlFor="daily-budget-input"
                  className="block text-xs font-medium text-[#636778] mb-1"
                >
                  Daily Target (₹)
                </label>
                <input
                  id="daily-budget-input"
                  type="number"
                  min={50}
                  max={1000}
                  value={dailyBudget}
                  onChange={(e) => setDailyBudget(Number(e.target.value))}
                  className="w-full font-mono tabular-nums bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-sm font-semibold text-[#282C3F]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#282C3F]/8">
            <label className="flex items-center gap-2 text-xs font-medium text-[#282C3F] cursor-pointer">
              <input
                type="checkbox"
                checked={examMode}
                onChange={(e) => setExamMode(e.target.checked)}
                className="accent-[#FC8019] w-4 h-4 rounded"
              />
              Exam Week Mode
            </label>
            <button
              type="submit"
              disabled={savingSettings}
              className="px-4 py-2 rounded-xl bg-[#282C3F] hover:bg-[#1E2130] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {savingSettings ? "Saving..." : "Save Budget"}
            </button>
          </div>
        </form>

        {/* Add Recurring Bowl Form */}
        <form
          onSubmit={handleAddMeal}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#282C3F]/8 p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <h2 className="font-display text-lg font-bold text-[#282C3F]">
              Schedule a Recurring Bowl
            </h2>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="plan-day" className="block text-xs font-medium text-[#282C3F] mb-1">
                  Day of Week
                </label>
                <select
                  id="plan-day"
                  value={day}
                  onChange={(e) => setDay(e.target.value as DayOfWeek)}
                  className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="plan-slot" className="block text-xs font-medium text-[#282C3F] mb-1">
                  Meal Slot
                </label>
                <select
                  id="plan-slot"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value as MealSlot)}
                  className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                >
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Study Snack">Study Snack</option>
                </select>
              </div>

              <div>
                <label htmlFor="plan-bowl" className="block text-xs font-medium text-[#282C3F] mb-1">
                  Choose Bowl
                </label>
                <select
                  id="plan-bowl"
                  value={selectedChoice}
                  onChange={(e) => setSelectedChoice(e.target.value)}
                  className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                >
                  <optgroup label="Recommended Bowls">
                    {presetBowls.map((b) => (
                      <option key={b.id} value={`preset:${b.id}`}>
                        {b.name} (₹{b.price})
                      </option>
                    ))}
                  </optgroup>
                  {savedCustomBowls.length > 0 && (
                    <optgroup label="Your Saved Custom Bowls">
                      {savedCustomBowls.map((sb) => (
                        <option key={sb.id} value={`custom:${sb.id}`}>
                          {sb.name} (₹{sb.total_price})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="plan-time" className="block text-xs font-medium text-[#282C3F] mb-1">
                  Preferred Delivery Time
                </label>
                <input
                  id="plan-time"
                  type="time"
                  value={mealTime}
                  onChange={(e) => setMealTime(e.target.value)}
                  className="w-full font-mono tabular-nums bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm font-medium"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add to Weekly Plan
            </button>
          </div>
        </form>
      </div>

      {/* 7-Day Weekly Schedule Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {DAYS.map((d) => {
          const dayItems = mealPlans.filter((m) => m.day_of_week === d);
          const daySpend = dayItems
            .filter((x) => x.status === "active")
            .reduce((s, x) => s + x.price, 0);

          return (
            <div
              key={d}
              className="bg-white rounded-2xl border border-[#282C3F]/8 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-[#282C3F]/8">
                <span className="font-display font-bold text-sm text-[#282C3F]">{d}</span>
                <span className="font-mono tabular-nums text-xs font-semibold text-[#FC8019]">
                  ₹{daySpend}
                </span>
              </div>

              {dayItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#636778]">No meals scheduled</div>
              ) : (
                dayItems.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl p-3 border text-xs space-y-2.5 ${
                        item.status === "active"
                          ? "bg-[#FFF9F3] border-[#282C3F]/10"
                          : "bg-slate-50 border-[#282C3F]/8 opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-[#FC8019]">
                          {item.meal_slot} ·{" "}
                          <span className="font-mono tabular-nums">{item.meal_time}</span>
                        </span>
                        <span className="font-mono tabular-nums font-semibold text-[#282C3F]">
                          ₹{item.price}
                        </span>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2">
                          <select
                            value={editBowlId}
                            onChange={(e) => setEditBowlId(e.target.value)}
                            aria-label="Change bowl"
                            className="w-full bg-white border border-[#282C3F]/15 rounded-lg px-2 py-1.5 text-xs"
                          >
                            {presetBowls.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} (₹{b.price})
                              </option>
                            ))}
                          </select>
                          <input
                            type="time"
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            aria-label="Change time"
                            className="w-full font-mono bg-white border border-[#282C3F]/15 rounded-lg px-2 py-1.5 text-xs"
                          />
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1 bg-[#FC8019] text-white py-1 rounded-lg font-semibold cursor-pointer"
                            >
                              <Check className="w-3 h-3" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 rounded-lg border border-[#282C3F]/15 text-[#636778] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="font-semibold text-[#282C3F] leading-snug">
                            {item.bowl_name}
                          </div>

                          {item.status !== "active" && (
                            <div className="text-[11px] font-semibold text-amber-800">
                              Status: {item.status === "paused" ? "Paused" : "Skipped this week"}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2 border-t border-[#282C3F]/8">
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => toggleStatus(item, "paused")}
                                title={item.status === "paused" ? "Resume meal" : "Pause meal"}
                                aria-label={item.status === "paused" ? "Resume meal" : "Pause meal"}
                                className="p-1.5 rounded-lg hover:bg-white text-[#636778] hover:text-[#282C3F] cursor-pointer"
                              >
                                {item.status === "paused" ? (
                                  <Play className="w-3.5 h-3.5 text-[#1BA672]" />
                                ) : (
                                  <Pause className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleStatus(item, "skipped")}
                                title="Skip this week"
                                aria-label="Skip this week"
                                className="p-1.5 rounded-lg hover:bg-white text-[#636778] hover:text-[#282C3F] cursor-pointer"
                              >
                                <SkipForward className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                title="Edit meal"
                                aria-label="Edit meal"
                                className="p-1.5 rounded-lg hover:bg-white text-[#636778] hover:text-[#282C3F] cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePlanItem(item.id)}
                                title="Cancel scheduled meal"
                                aria-label="Cancel scheduled meal"
                                className="p-1.5 rounded-lg hover:bg-white text-[#636778] hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onOrderPlanItem(item)}
                              className="text-[11px] font-semibold text-[#FC8019] hover:underline whitespace-nowrap cursor-pointer"
                            >
                              Order
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
