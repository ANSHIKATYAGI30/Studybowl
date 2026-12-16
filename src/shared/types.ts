export type IngredientCategory = "base" | "protein" | "vegetables" | "extras";

export type DietaryPref = "all" | "veg" | "vegan";
export type NutritionGoal = "balanced" | "protein" | "iron" | "fibre" | "exam_focus";
export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
export type MealSlot = "Lunch" | "Dinner" | "Study Snack";
export type PlanStatus = "active" | "paused" | "skipped";
export type PaymentMethod = "Swiggy StudyPay UPI" | "Campus Meal Wallet" | "Pay on Delivery";

export interface NutritionTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  vitamin_c: number;
  calcium: number;
}

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  price: number;
  serving_desc: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fibre: number;
  iron: number;
  vitamin_c: number;
  calcium: number;
  is_veg: boolean;
  is_vegan: boolean;
  benefit: string;
  tags: string[];
}

export interface PresetBowlDefinition {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  category_tag: string;
  image_url: string | null;
  illustration_variant?: "sprouts" | "egg_millet";
  ingredient_ids: string[];
  recommended_for: NutritionGoal[];
  prep_time_mins: number;
  is_popular: boolean;
}

export interface PresetBowl extends PresetBowlDefinition {
  price: number;
  ingredients: Ingredient[];
  nutrition: NutritionTotals;
  is_veg: boolean;
  is_vegan: boolean;
}

export interface SavedCustomBowl {
  id: number;
  name: string;
  ingredient_ids: string[];
  total_price: number;
  nutrition: NutritionTotals;
  created_at: string;
}

export interface PlannerSettings {
  weekly_budget: number;
  daily_budget: number;
  exam_mode: boolean;
}

export interface MealPlanItem {
  id: number;
  day_of_week: DayOfWeek;
  meal_slot: MealSlot;
  meal_time: string;
  bowl_id: string | null;
  bowl_name: string;
  custom_ingredients: string[];
  price: number;
  status: PlanStatus;
  created_at: string;
}

export interface OrderItem {
  item_type: "preset" | "custom";
  bowl_id: string | null;
  name: string;
  quantity: number;
  unit_price: number;
  ingredient_ids: string[];
  nutrition: NutritionTotals;
}

export interface CartItem extends OrderItem {
  uid: string;
}

export interface OrderRecord {
  id: number;
  order_code: string;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  discount: number;
  total: number;
  delivery_date: string;
  delivery_slot: string;
  hostel_address: string;
  payment_method: PaymentMethod;
  status: string;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  recommended_bowl_ids: string[];
  suggested_ingredient_ids: string[];
  source: string;
  created_at: string;
}

export interface RecommendationItem {
  bowl: PresetBowl;
  why_recommended: string;
}

export interface RecommendationResponse {
  source: "gemini" | "grounded_engine";
  summary: string;
  recommendations: RecommendationItem[];
}

export interface BootstrapPayload {
  ingredients: Ingredient[];
  preset_bowls: PresetBowl[];
  planner_settings: PlannerSettings;
  meal_plans: MealPlanItem[];
  saved_custom_bowls: SavedCustomBowl[];
  orders: OrderRecord[];
  chat_messages: ChatMessage[];
}
