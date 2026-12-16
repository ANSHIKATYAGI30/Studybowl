import type {
  BootstrapPayload,
  ChatMessage,
  DayOfWeek,
  DietaryPref,
  MealPlanItem,
  MealSlot,
  NutritionGoal,
  OrderItem,
  OrderRecord,
  PaymentMethod,
  PlannerSettings,
  RecommendationResponse,
  SavedCustomBowl,
} from "../shared/types";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      // ignore non-JSON error
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  bootstrap: () => request<BootstrapPayload>("/api/bootstrap"),

  getRecommendations: (payload: {
    budget: number;
    dietary_pref: DietaryPref;
    goal: NutritionGoal;
    food_prefs: string;
  }) =>
    request<RecommendationResponse>("/api/recommendations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  saveCustomBowl: (payload: { name: string; ingredient_ids: string[] }) =>
    request<SavedCustomBowl>("/api/custom-bowls", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteCustomBowl: (id: number) =>
    request<{ deleted: boolean }>(`/api/custom-bowls/${id}`, {
      method: "DELETE",
    }),

  updatePlannerSettings: (payload: PlannerSettings) =>
    request<PlannerSettings>("/api/planner/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  addMealPlanItem: (payload: {
    day_of_week: DayOfWeek;
    meal_slot: MealSlot;
    meal_time: string;
    bowl_id: string | null;
    bowl_name: string;
    custom_ingredients: string[];
  }) =>
    request<MealPlanItem>("/api/planner/items", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateMealPlanItem: (id: number, payload: Partial<MealPlanItem>) =>
    request<MealPlanItem>(`/api/planner/items/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteMealPlanItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/planner/items/${id}`, {
      method: "DELETE",
    }),

  createOrder: (payload: {
    items: OrderItem[];
    delivery_date: string;
    delivery_slot: string;
    hostel_address: string;
    payment_method: PaymentMethod;
  }) =>
    request<OrderRecord>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  sendChat: (payload: { message: string; current_bowl_ingredient_ids: string[] }) =>
    request<ChatMessage>("/api/chat", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  resetChat: () =>
    request<ChatMessage[]>("/api/chat", {
      method: "DELETE",
    }),
};
