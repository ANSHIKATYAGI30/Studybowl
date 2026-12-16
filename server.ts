import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import {
  computeNutrition,
  getHydratedPresetBowls,
  INGREDIENT_MAP,
  INGREDIENTS,
} from "./src/shared/nutritionData.ts";
import type {
  DayOfWeek,
  DietaryPref,
  MealSlot,
  NutritionGoal,
  OrderItem,
  PaymentMethod,
  PlanStatus,
} from "./src/shared/types.ts";
import {
  db,
  getChatMessages,
  getMealPlans,
  getOrders,
  getPlannerSettings,
  getSavedCustomBowls,
  initDatabase,
} from "./src/server/db.ts";
import { chatWithBowlBuddy, generateRecommendations } from "./src/server/aiService.ts";

const VALID_DAYS = new Set<DayOfWeek>(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
const VALID_SLOTS = new Set<MealSlot>(["Lunch", "Dinner", "Study Snack"]);
const VALID_STATUSES = new Set<PlanStatus>(["active", "paused", "skipped"]);
const VALID_DIETS = new Set<DietaryPref>(["all", "veg", "vegan"]);
const VALID_GOALS = new Set<NutritionGoal>(["balanced", "protein", "iron", "fibre", "exam_focus"]);
const VALID_PAYMENTS = new Set<PaymentMethod>([
  "Swiggy StudyPay UPI",
  "Campus Meal Wallet",
  "Pay on Delivery",
]);

async function startServer() {
  initDatabase();

  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Health
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", app: "Swiggy StudyBowl" });
  });

  // Bootstrap initial state
  app.get("/api/bootstrap", (_req, res) => {
    res.json({
      ingredients: INGREDIENTS,
      preset_bowls: getHydratedPresetBowls(),
      planner_settings: getPlannerSettings(),
      meal_plans: getMealPlans(),
      saved_custom_bowls: getSavedCustomBowls(),
      orders: getOrders(),
      chat_messages: getChatMessages(),
    });
  });

  // AI Meal Recommendations
  app.post("/api/recommendations", async (req, res) => {
    try {
      const budget = Math.min(500, Math.max(60, Number(req.body?.budget) || 125));
      const dietary_pref: DietaryPref = VALID_DIETS.has(req.body?.dietary_pref)
        ? req.body.dietary_pref
        : "all";
      const goal: NutritionGoal = VALID_GOALS.has(req.body?.goal) ? req.body.goal : "balanced";
      const food_prefs =
        typeof req.body?.food_prefs === "string" ? req.body.food_prefs.slice(0, 120) : "";

      const result = await generateRecommendations({
        budget,
        dietary_pref,
        goal,
        food_prefs,
      });
      res.json(result);
    } catch (err) {
      console.error("[StudyBowl] /api/recommendations error:", err);
      res.status(500).json({ error: "Could not generate meal recommendations." });
    }
  });

  // Save custom bowl
  app.post("/api/custom-bowls", (req, res) => {
    const rawName = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const rawIds: unknown[] = Array.isArray(req.body?.ingredient_ids) ? req.body.ingredient_ids : [];
    const validIds = rawIds.filter(
      (id): id is string => typeof id === "string" && Boolean(INGREDIENT_MAP[id])
    );

    if (rawName.length < 2 || rawName.length > 60) {
      res.status(400).json({ error: "Bowl name must be between 2 and 60 characters." });
      return;
    }
    if (validIds.length === 0) {
      res.status(400).json({ error: "Select at least one valid ingredient." });
      return;
    }

    const { totalPrice, nutrition } = computeNutrition(validIds);
    const info = db
      .prepare(
        `INSERT INTO saved_custom_bowls (name, ingredient_ids_json, total_price, nutrition_json)
         VALUES (?, ?, ?, ?)`
      )
      .run(rawName, JSON.stringify(validIds), totalPrice, JSON.stringify(nutrition));

    const row = db
      .prepare("SELECT * FROM saved_custom_bowls WHERE id = ?")
      .get(info.lastInsertRowid) as {
      id: number;
      name: string;
      ingredient_ids_json: string;
      total_price: number;
      nutrition_json: string;
      created_at: string;
    };

    res.status(201).json({
      id: row.id,
      name: row.name,
      ingredient_ids: JSON.parse(row.ingredient_ids_json),
      total_price: row.total_price,
      nutrition: JSON.parse(row.nutrition_json),
      created_at: row.created_at,
    });
  });

  app.delete("/api/custom-bowls/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid bowl ID." });
      return;
    }
    db.prepare("DELETE FROM saved_custom_bowls WHERE id = ?").run(id);
    res.json({ deleted: true });
  });

  // Planner settings
  app.put("/api/planner/settings", (req, res) => {
    const weekly_budget = Math.min(5000, Math.max(200, Math.round(Number(req.body?.weekly_budget) || 850)));
    const daily_budget = Math.min(1000, Math.max(50, Math.round(Number(req.body?.daily_budget) || 130)));
    const exam_mode = Boolean(req.body?.exam_mode);

    db.prepare(
      "UPDATE planner_settings SET weekly_budget = ?, daily_budget = ?, exam_mode = ? WHERE id = 1"
    ).run(weekly_budget, daily_budget, exam_mode ? 1 : 0);

    res.json({ weekly_budget, daily_budget, exam_mode });
  });

  // Add meal plan entry
  app.post("/api/planner/items", (req, res) => {
    const day_of_week = req.body?.day_of_week as DayOfWeek;
    const meal_slot = req.body?.meal_slot as MealSlot;
    const meal_time =
      typeof req.body?.meal_time === "string" && /^\d{2}:\d{2}$/.test(req.body.meal_time)
        ? req.body.meal_time
        : "13:00";

    if (!VALID_DAYS.has(day_of_week) || !VALID_SLOTS.has(meal_slot)) {
      res.status(400).json({ error: "Invalid day or meal slot." });
      return;
    }

    const presetBowls = getHydratedPresetBowls();
    const bowl_id = typeof req.body?.bowl_id === "string" ? req.body.bowl_id : null;
    const preset = bowl_id ? presetBowls.find((b) => b.id === bowl_id) : undefined;

    let bowl_name = "";
    let custom_ingredients: string[] = [];
    let price = 0;

    if (preset) {
      bowl_name = preset.name;
      price = preset.price;
    } else {
      const rawCustom: unknown[] = Array.isArray(req.body?.custom_ingredients)
        ? req.body.custom_ingredients
        : [];
      custom_ingredients = rawCustom.filter(
        (id): id is string => typeof id === "string" && Boolean(INGREDIENT_MAP[id])
      );
      if (custom_ingredients.length === 0) {
        res.status(400).json({ error: "Provide a valid preset bowl or custom ingredients." });
        return;
      }
      const { totalPrice } = computeNutrition(custom_ingredients);
      price = totalPrice;
      bowl_name =
        typeof req.body?.bowl_name === "string" && req.body.bowl_name.trim().length > 0
          ? req.body.bowl_name.trim().slice(0, 60)
          : "Custom StudyBowl";
    }

    const info = db
      .prepare(
        `INSERT INTO meal_plans (day_of_week, meal_slot, meal_time, bowl_id, bowl_name, custom_ingredients_json, price, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`
      )
      .run(
        day_of_week,
        meal_slot,
        meal_time,
        preset ? preset.id : null,
        bowl_name,
        JSON.stringify(custom_ingredients),
        price
      );

    const row = db
      .prepare("SELECT * FROM meal_plans WHERE id = ?")
      .get(info.lastInsertRowid) as {
      id: number;
      day_of_week: DayOfWeek;
      meal_slot: MealSlot;
      meal_time: string;
      bowl_id: string | null;
      bowl_name: string;
      custom_ingredients_json: string;
      price: number;
      status: PlanStatus;
      created_at: string;
    };

    res.status(201).json({
      id: row.id,
      day_of_week: row.day_of_week,
      meal_slot: row.meal_slot,
      meal_time: row.meal_time,
      bowl_id: row.bowl_id,
      bowl_name: row.bowl_name,
      custom_ingredients: JSON.parse(row.custom_ingredients_json),
      price: row.price,
      status: row.status,
      created_at: row.created_at,
    });
  });

  // Update meal plan entry (pause/skip/resume/edit time or bowl)
  app.patch("/api/planner/items/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid meal plan ID." });
      return;
    }
    const existing = db.prepare("SELECT * FROM meal_plans WHERE id = ?").get(id) as
      | {
          id: number;
          day_of_week: DayOfWeek;
          meal_slot: MealSlot;
          meal_time: string;
          bowl_id: string | null;
          bowl_name: string;
          custom_ingredients_json: string;
          price: number;
          status: PlanStatus;
          created_at: string;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: "Scheduled meal not found." });
      return;
    }

    const meal_time =
      typeof req.body?.meal_time === "string" && /^\d{2}:\d{2}$/.test(req.body.meal_time)
        ? req.body.meal_time
        : existing.meal_time;
    const status: PlanStatus = VALID_STATUSES.has(req.body?.status)
      ? req.body.status
      : existing.status;

    let bowl_id = existing.bowl_id;
    let bowl_name = existing.bowl_name;
    let price = existing.price;

    if (typeof req.body?.bowl_id === "string") {
      const preset = getHydratedPresetBowls().find((b) => b.id === req.body.bowl_id);
      if (preset) {
        bowl_id = preset.id;
        bowl_name = preset.name;
        price = preset.price;
      }
    }

    db.prepare(
      `UPDATE meal_plans SET meal_time = ?, bowl_id = ?, bowl_name = ?, price = ?, status = ? WHERE id = ?`
    ).run(meal_time, bowl_id, bowl_name, price, status, id);

    const updated = db.prepare("SELECT * FROM meal_plans WHERE id = ?").get(id) as typeof existing;
    res.json({
      id: updated.id,
      day_of_week: updated.day_of_week,
      meal_slot: updated.meal_slot,
      meal_time: updated.meal_time,
      bowl_id: updated.bowl_id,
      bowl_name: updated.bowl_name,
      custom_ingredients: JSON.parse(updated.custom_ingredients_json),
      price: updated.price,
      status: updated.status,
      created_at: updated.created_at,
    });
  });

  app.delete("/api/planner/items/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid meal plan ID." });
      return;
    }
    db.prepare("DELETE FROM meal_plans WHERE id = ?").run(id);
    res.json({ deleted: true });
  });

  // Create simulated order (server recalculates authoritative prices & nutrition)
  app.post("/api/orders", (req, res) => {
    const rawItems: unknown[] = Array.isArray(req.body?.items) ? req.body.items : [];
    const delivery_date =
      typeof req.body?.delivery_date === "string" && req.body.delivery_date.trim()
        ? req.body.delivery_date.trim().slice(0, 40)
        : "Today";
    const delivery_slot =
      typeof req.body?.delivery_slot === "string" && req.body.delivery_slot.trim()
        ? req.body.delivery_slot.trim().slice(0, 40)
        : "1:00 PM – 1:30 PM";
    const hostel_address =
      typeof req.body?.hostel_address === "string" ? req.body.hostel_address.trim().slice(0, 120) : "";
    const payment_method: PaymentMethod = VALID_PAYMENTS.has(req.body?.payment_method)
      ? req.body.payment_method
      : "Swiggy StudyPay UPI";

    if (rawItems.length === 0) {
      res.status(400).json({ error: "Cart cannot be empty." });
      return;
    }
    if (hostel_address.length < 3) {
      res.status(400).json({ error: "Enter a valid hostel or campus delivery location." });
      return;
    }

    const presetBowls = getHydratedPresetBowls();
    const verifiedItems: OrderItem[] = [];

    for (const raw of rawItems) {
      const candidate = raw as Record<string, unknown>;
      const quantity = Math.min(20, Math.max(1, Math.round(Number(candidate?.quantity) || 1)));
      const itemType = candidate?.item_type === "preset" ? "preset" : "custom";

      if (itemType === "preset" && typeof candidate?.bowl_id === "string") {
        const preset = presetBowls.find((b) => b.id === candidate.bowl_id);
        if (preset) {
          verifiedItems.push({
            item_type: "preset",
            bowl_id: preset.id,
            name: preset.name,
            quantity,
            unit_price: preset.price,
            ingredient_ids: preset.ingredient_ids,
            nutrition: preset.nutrition,
          });
          continue;
        }
      }

      const rawIngs = Array.isArray(candidate?.ingredient_ids) ? candidate.ingredient_ids : [];
      const validIngs = rawIngs.filter(
        (id): id is string => typeof id === "string" && Boolean(INGREDIENT_MAP[id])
      );
      if (validIngs.length === 0) continue;
      const { totalPrice, nutrition } = computeNutrition(validIngs);
      const customName =
        typeof candidate?.name === "string" && candidate.name.trim()
          ? candidate.name.trim().slice(0, 60)
          : "Custom StudyBowl";

      verifiedItems.push({
        item_type: "custom",
        bowl_id: null,
        name: customName,
        quantity,
        unit_price: totalPrice,
        ingredient_ids: validIngs,
        nutrition,
      });
    }

    if (verifiedItems.length === 0) {
      res.status(400).json({ error: "No valid items found in order." });
      return;
    }

    const subtotal = verifiedItems.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
    const delivery_fee = subtotal >= 149 ? 0 : 15;
    const discount = subtotal >= 120 ? 15 : 0;
    const total = Math.max(0, subtotal + delivery_fee - discount);
    const order_code = `SWG-SB-${Math.floor(2000 + Math.random() * 7999)}`;

    const info = db
      .prepare(
        `INSERT INTO orders (order_code, items_json, subtotal, delivery_fee, discount, total, delivery_date, delivery_slot, hostel_address, payment_method, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Preparing')`
      )
      .run(
        order_code,
        JSON.stringify(verifiedItems),
        subtotal,
        delivery_fee,
        discount,
        total,
        delivery_date,
        delivery_slot,
        hostel_address,
        payment_method
      );

    const created = db
      .prepare("SELECT * FROM orders WHERE id = ?")
      .get(info.lastInsertRowid) as {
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
      payment_method: PaymentMethod;
      status: string;
      created_at: string;
    };

    res.status(201).json({
      id: created.id,
      order_code: created.order_code,
      items: JSON.parse(created.items_json),
      subtotal: created.subtotal,
      delivery_fee: created.delivery_fee,
      discount: created.discount,
      total: created.total,
      delivery_date: created.delivery_date,
      delivery_slot: created.delivery_slot,
      hostel_address: created.hostel_address,
      payment_method: created.payment_method,
      status: created.status,
      created_at: created.created_at,
    });
  });

  // BowlBuddy AI Chat
  app.post("/api/chat", async (req, res) => {
    try {
      const message =
        typeof req.body?.message === "string" ? req.body.message.trim().slice(0, 600) : "";
      if (!message) {
        res.status(400).json({ error: "Message cannot be empty." });
        return;
      }

      const rawBowlIds: unknown[] = Array.isArray(req.body?.current_bowl_ingredient_ids)
        ? req.body.current_bowl_ingredient_ids
        : [];
      const currentBowlIds = rawBowlIds.filter(
        (id): id is string => typeof id === "string" && Boolean(INGREDIENT_MAP[id])
      );

      db.prepare(
        `INSERT INTO chat_messages (role, content, recommended_bowl_ids_json, suggested_ingredient_ids_json, source)
         VALUES ('user', ?, '[]', '[]', 'user')`
      ).run(message);

      const aiReply = await chatWithBowlBuddy(message, currentBowlIds);

      const info = db
        .prepare(
          `INSERT INTO chat_messages (role, content, recommended_bowl_ids_json, suggested_ingredient_ids_json, source)
           VALUES ('assistant', ?, ?, ?, ?)`
        )
        .run(
          aiReply.content,
          JSON.stringify(aiReply.recommended_bowl_ids),
          JSON.stringify(aiReply.suggested_ingredient_ids),
          aiReply.source
        );

      const row = db
        .prepare("SELECT * FROM chat_messages WHERE id = ?")
        .get(info.lastInsertRowid) as {
        id: number;
        role: "assistant";
        content: string;
        recommended_bowl_ids_json: string;
        suggested_ingredient_ids_json: string;
        source: string;
        created_at: string;
      };

      res.json({
        id: row.id,
        role: row.role,
        content: row.content,
        recommended_bowl_ids: JSON.parse(row.recommended_bowl_ids_json),
        suggested_ingredient_ids: JSON.parse(row.suggested_ingredient_ids_json),
        source: row.source,
        created_at: row.created_at,
      });
    } catch (err) {
      console.error("[StudyBowl] /api/chat error:", err);
      res.status(500).json({ error: "BowlBuddy could not respond right now." });
    }
  });

  app.delete("/api/chat", (_req, res) => {
    db.prepare("DELETE FROM chat_messages").run();
    const welcome =
      "Fresh start! Tell me your budget, craving, or exam-week goal and I'll suggest the smartest bowl or custom swap.";
    db.prepare(
      `INSERT INTO chat_messages (role, content, recommended_bowl_ids_json, suggested_ingredient_ids_json, source)
       VALUES ('assistant', ?, '["bowl_study"]', '[]', 'grounded_engine')`
    ).run(welcome);
    res.json(getChatMessages());
  });

  const isProd = process.env.NODE_ENV === "production";
  const distDir = path.resolve(process.cwd(), "dist");

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Swiggy StudyBowl server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
