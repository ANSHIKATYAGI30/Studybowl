import Database from "better-sqlite3";
import path from "node:path";
import { computeNutrition, PRESET_BOWL_DEFS } from "../shared/nutritionData.ts";
import type {
  ChatMessage,
  MealPlanItem,
  OrderRecord,
  PlannerSettings,
  SavedCustomBowl,
} from "../shared/types.ts";

const DB_FILE = path.resolve(process.cwd(), "studybowl.db");
export const db = new Database(DB_FILE);

db.pragma("journal_mode = WAL");

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS saved_custom_bowls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      ingredient_ids_json TEXT NOT NULL,
      total_price INTEGER NOT NULL,
      nutrition_json TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS planner_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      weekly_budget INTEGER NOT NULL DEFAULT 850,
      daily_budget INTEGER NOT NULL DEFAULT 130,
      exam_mode INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS meal_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day_of_week TEXT NOT NULL,
      meal_slot TEXT NOT NULL,
      meal_time TEXT NOT NULL,
      bowl_id TEXT,
      bowl_name TEXT NOT NULL,
      custom_ingredients_json TEXT NOT NULL DEFAULT '[]',
      price INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      items_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL,
      discount INTEGER NOT NULL,
      total INTEGER NOT NULL,
      delivery_date TEXT NOT NULL,
      delivery_slot TEXT NOT NULL,
      hostel_address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Preparing',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      recommended_bowl_ids_json TEXT NOT NULL DEFAULT '[]',
      suggested_ingredient_ids_json TEXT NOT NULL DEFAULT '[]',
      source TEXT NOT NULL DEFAULT 'grounded_engine',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const settingsCount = (
    db.prepare("SELECT COUNT(*) as c FROM planner_settings").get() as { c: number }
  ).c;
  if (settingsCount === 0) {
    db.prepare(
      "INSERT INTO planner_settings (id, weekly_budget, daily_budget, exam_mode) VALUES (1, 850, 130, 1)"
    ).run();
  }

  const plansCount = (
    db.prepare("SELECT COUNT(*) as c FROM meal_plans").get() as { c: number }
  ).c;
  if (plansCount === 0) {
    const insertPlan = db.prepare(`
      INSERT INTO meal_plans (day_of_week, meal_slot, meal_time, bowl_id, bowl_name, custom_ingredients_json, price, status)
      VALUES (?, ?, ?, ?, ?, '[]', ?, 'active')
    `);
    const demoPlans = [
      ["Mon", "Lunch", "13:00", "bowl_study", "Everyday Study Bowl"],
      ["Tue", "Lunch", "13:15", "bowl_protein", "Campus Protein Power Bowl"],
      ["Wed", "Dinner", "20:00", "bowl_iron", "Iron Boost & Focus Bowl"],
      ["Thu", "Lunch", "13:00", "bowl_comfort", "Hostel Comfort Rajma-Khichdi"],
      ["Fri", "Study Snack", "17:30", "bowl_quick", "10-Min Quick Bite Sprouts Bowl"],
    ] as const;

    for (const [day, slot, time, bid, bname] of demoPlans) {
      const def = PRESET_BOWL_DEFS.find((b) => b.id === bid);
      if (!def) continue;
      const { totalPrice } = computeNutrition(def.ingredient_ids);
      insertPlan.run(day, slot, time, bid, bname, totalPrice);
    }
  }

  const ordersCount = (
    db.prepare("SELECT COUNT(*) as c FROM orders").get() as { c: number }
  ).c;
  if (ordersCount === 0) {
    const studyDef = PRESET_BOWL_DEFS.find((b) => b.id === "bowl_study")!;
    const { totalPrice, nutrition } = computeNutrition(studyDef.ingredient_ids);
    const sampleItems = [
      {
        item_type: "preset",
        bowl_id: studyDef.id,
        name: studyDef.name,
        quantity: 1,
        unit_price: totalPrice,
        ingredient_ids: studyDef.ingredient_ids,
        nutrition,
      },
    ];
    db.prepare(`
      INSERT INTO orders (order_code, items_json, subtotal, delivery_fee, discount, total, delivery_date, delivery_slot, hostel_address, payment_method, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      "SWG-SB-1042",
      JSON.stringify(sampleItems),
      totalPrice,
      15,
      0,
      totalPrice + 15,
      "Yesterday",
      "1:00 PM – 1:30 PM",
      "Hostel Block B, Main Gate",
      "Swiggy StudyPay UPI",
      "Delivered"
    );
  }

  const chatCount = (
    db.prepare("SELECT COUNT(*) as c FROM chat_messages").get() as { c: number }
  ).c;
  if (chatCount === 0) {
    const welcome =
      "Hey! I'm **BowlBuddy**, your StudyBowl nutrition & budget companion. Ask me for filling meals under ₹120, cheap protein swaps, exam-week combos, or tips to balance your custom bowl.";
    db.prepare(`
      INSERT INTO chat_messages (role, content, recommended_bowl_ids_json, suggested_ingredient_ids_json, source)
      VALUES ('assistant', ?, '["bowl_study","bowl_iron"]', '[]', 'grounded_engine')
    `).run(welcome);
  }
}

export function getPlannerSettings(): PlannerSettings {
  const row = db
    .prepare("SELECT weekly_budget, daily_budget, exam_mode FROM planner_settings WHERE id = 1")
    .get() as { weekly_budget: number; daily_budget: number; exam_mode: number };
  return {
    weekly_budget: row.weekly_budget,
    daily_budget: row.daily_budget,
    exam_mode: Boolean(row.exam_mode),
  };
}

export function getMealPlans(): MealPlanItem[] {
  const rows = db.prepare("SELECT * FROM meal_plans ORDER BY id ASC").all() as Array<{
    id: number;
    day_of_week: MealPlanItem["day_of_week"];
    meal_slot: MealPlanItem["meal_slot"];
    meal_time: string;
    bowl_id: string | null;
    bowl_name: string;
    custom_ingredients_json: string;
    price: number;
    status: MealPlanItem["status"];
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    day_of_week: r.day_of_week,
    meal_slot: r.meal_slot,
    meal_time: r.meal_time,
    bowl_id: r.bowl_id,
    bowl_name: r.bowl_name,
    custom_ingredients: JSON.parse(r.custom_ingredients_json),
    price: r.price,
    status: r.status,
    created_at: r.created_at,
  }));
}

export function getSavedCustomBowls(): SavedCustomBowl[] {
  const rows = db.prepare("SELECT * FROM saved_custom_bowls ORDER BY id DESC").all() as Array<{
    id: number;
    name: string;
    ingredient_ids_json: string;
    total_price: number;
    nutrition_json: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    ingredient_ids: JSON.parse(r.ingredient_ids_json),
    total_price: r.total_price,
    nutrition: JSON.parse(r.nutrition_json),
    created_at: r.created_at,
  }));
}

export function getOrders(): OrderRecord[] {
  const rows = db.prepare("SELECT * FROM orders ORDER BY id DESC").all() as Array<{
    id: number;
    order_code: string;
    items_json: string;
    subtotal: number;
    delivery_fee: number;
    discount: number;
    total: number;
    delivery_date: string;
    delivery_slot: string;
    hostel_address: string;
    payment_method: OrderRecord["payment_method"];
    status: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    order_code: r.order_code,
    items: JSON.parse(r.items_json),
    subtotal: r.subtotal,
    delivery_fee: r.delivery_fee,
    discount: r.discount,
    total: r.total,
    delivery_date: r.delivery_date,
    delivery_slot: r.delivery_slot,
    hostel_address: r.hostel_address,
    payment_method: r.payment_method,
    status: r.status,
    created_at: r.created_at,
  }));
}

export function getChatMessages(): ChatMessage[] {
  const rows = db.prepare("SELECT * FROM chat_messages ORDER BY id ASC").all() as Array<{
    id: number;
    role: "user" | "assistant";
    content: string;
    recommended_bowl_ids_json: string;
    suggested_ingredient_ids_json: string;
    source: string;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    role: r.role,
    content: r.content,
    recommended_bowl_ids: JSON.parse(r.recommended_bowl_ids_json),
    suggested_ingredient_ids: JSON.parse(r.suggested_ingredient_ids_json),
    source: r.source,
    created_at: r.created_at,
  }));
}
