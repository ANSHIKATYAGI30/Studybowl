import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  computeNutrition,
  getHydratedPresetBowls,
  INGREDIENT_MAP,
  INGREDIENTS,
} from "../shared/nutritionData.ts";
import type { DietaryPref, NutritionGoal, PresetBowl, RecommendationResponse } from "../shared/types.ts";

const GEMINI_MODEL = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function buildGroundingContext(currentBowlIds: string[] = []): string {
  const bowls = getHydratedPresetBowls();
  const bowlLines = bowls.map((b) => {
    const n = b.nutrition;
    return `- ${b.id} | ${b.name} | ₹${b.price} | veg=${b.is_veg} vegan=${b.is_vegan} | kcal=${n.calories} protein=${n.protein}g carbs=${n.carbs}g fat=${n.fat}g fibre=${n.fibre}g iron=${n.iron}mg vitC=${n.vitamin_c}mg calcium=${n.calcium}mg | ingredients=${b.ingredient_ids.join(",")}`;
  });

  const ingLines = INGREDIENTS.map(
    (i) =>
      `- ${i.id} | ${i.name} (${i.category}) | ₹${i.price} | ${i.serving_desc} | veg=${i.is_veg} vegan=${i.is_vegan} | kcal=${i.calories} protein=${i.protein}g carbs=${i.carbs}g fat=${i.fat}g fibre=${i.fibre}g iron=${i.iron}mg vitC=${i.vitamin_c}mg`
  );

  let currentBowlStr = "None selected";
  if (currentBowlIds.length > 0) {
    const { totalPrice, nutrition, selectedIngredients } = computeNutrition(currentBowlIds);
    currentBowlStr = `Ingredients: ${selectedIngredients.map((i) => i.name).join(", ")} | Total ₹${totalPrice} | kcal=${nutrition.calories}, protein=${nutrition.protein}g, carbs=${nutrition.carbs}g, fat=${nutrition.fat}g, fibre=${nutrition.fibre}g, iron=${nutrition.iron}mg, vitC=${nutrition.vitamin_c}mg`;
  }

  return [
    "AUTHORITATIVE PRESET BOWLS (USE ONLY THESE EXACT NUMBERS AND IDS):",
    ...bowlLines,
    "",
    "AUTHORITATIVE INGREDIENTS (USE ONLY THESE EXACT NUMBERS AND IDS):",
    ...ingLines,
    "",
    `STUDENT'S CURRENT CUSTOM BOWL: ${currentBowlStr}`,
  ].join("\n");
}

function scoreCandidates(
  bowls: PresetBowl[],
  budget: number,
  dietaryPref: DietaryPref,
  goal: NutritionGoal,
  foodPrefs: string
): PresetBowl[] {
  const filtered = bowls.filter((b) => {
    if (dietaryPref === "veg") return b.is_veg;
    if (dietaryPref === "vegan") return b.is_vegan;
    return true;
  });
  const pool = filtered.length > 0 ? filtered : bowls;

  const prefTokens = (foodPrefs || "")
    .toLowerCase()
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 2);

  const scored = pool.map((b) => {
    const n = b.nutrition;
    let score = 50;
    if (b.price <= budget) {
      score += 24;
    } else {
      score -= Math.min(28, Math.floor((b.price - budget) / 2));
    }

    if (goal === "protein") score += n.protein * 1.15;
    else if (goal === "iron") score += n.iron * 4.5 + (n.vitamin_c >= 15 ? 5 : 0);
    else if (goal === "fibre") score += n.fibre * 2.1;
    else if (goal === "exam_focus") score += n.protein * 0.75 + n.iron * 2.5 + n.fibre;
    else score += Math.min(n.protein, 25) * 0.65 + Math.min(n.fibre, 12);

    if (b.recommended_for.includes(goal)) score += 8;

    const searchable = `${b.name} ${b.description} ${b.ingredients.map((i) => i.name).join(" ")}`.toLowerCase();
    for (const tok of prefTokens) {
      if (searchable.includes(tok)) score += 12;
    }

    return { score, bowl: b };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((item) => item.bowl);
}

const GOAL_LABELS: Record<NutritionGoal, string> = {
  protein: "protein intake and steady satiety",
  iron: "dietary iron and absorption support",
  fibre: "digestive comfort and steady energy",
  exam_focus: "sustained focus during study sessions",
  balanced: "everyday balanced student nutrition",
};

export async function generateRecommendations(params: {
  budget: number;
  dietary_pref: DietaryPref;
  goal: NutritionGoal;
  food_prefs: string;
}): Promise<RecommendationResponse> {
  const bowls = getHydratedPresetBowls();
  const topBowls = scoreCandidates(
    bowls,
    params.budget,
    params.dietary_pref,
    params.goal,
    params.food_prefs
  );

  const ai = getGeminiClient();
  if (ai) {
    try {
      const context = buildGroundingContext();
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: `Student inputs: Max budget=₹${params.budget}, Diet=${params.dietary_pref}, Goal=${params.goal}, Cravings/preferences="${params.food_prefs || "none"}". Top candidate bowl_ids in priority order: ${topBowls.map((b) => b.id).join(", ")}. Explain concisely why each candidate fits this student.`,
        config: {
          systemInstruction:
            "You are Swiggy StudyBowl's student nutrition recommender. Return crisp JSON explaining why each recommended bowl fits the student's budget and goal. STRICT RULE: Cite only exact rupee prices and exact nutritional figures from the provided database. Mention values are estimates.\n\n" +
            context,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "1-2 sentence overview tailored to the student's budget and goal.",
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    bowl_id: { type: Type.STRING },
                    why: {
                      type: Type.STRING,
                      description:
                        "2 concise grounded sentences citing exact ₹ price and nutrient values from context.",
                    },
                  },
                  required: ["bowl_id", "why"],
                },
              },
            },
            required: ["summary", "items"],
          },
        },
      });

      const raw = response.text?.trim();
      if (raw) {
        const parsed = JSON.parse(raw) as {
          summary?: string;
          items?: Array<{ bowl_id: string; why: string }>;
        };
        const whyMap = new Map((parsed.items || []).map((i) => [i.bowl_id, i.why]));
        return {
          source: "gemini",
          summary:
            parsed.summary ||
            `Top ${topBowls.length} bowls matched for ${GOAL_LABELS[params.goal]} around ₹${params.budget}.`,
          recommendations: topBowls.map((b) => {
            const n = b.nutrition;
            return {
              bowl: b,
              why_recommended:
                whyMap.get(b.id) ||
                `At ₹${b.price}, delivers an estimated ${n.protein}g protein, ${n.iron}mg iron, and ${n.fibre}g fibre (${Math.round(n.calories)} kcal).`,
            };
          }),
        };
      }
    } catch (err) {
      console.error("[StudyBowl] Gemini recommendation fallback triggered:", err);
    }
  }

  // Grounded deterministic fallback
  return {
    source: "grounded_engine",
    summary: `Matched ${topBowls.length} bowls tuned for ${GOAL_LABELS[params.goal]} around your ₹${params.budget} budget.`,
    recommendations: topBowls.map((b) => {
      const n = b.nutrition;
      const budgetNote =
        b.price <= params.budget
          ? `Fits within your ₹${params.budget} budget at ₹${b.price}.`
          : `Slightly above ₹${params.budget} at ₹${b.price}, selected for strong nutrient density per rupee.`;
      const vitNote =
        params.goal === "iron" && n.vitamin_c >= 15
          ? ` Includes ${n.vitamin_c}mg estimated vitamin C to support plant-iron absorption.`
          : "";
      return {
        bowl: b,
        why_recommended: `${budgetNote} Provides an estimated ${n.protein}g protein, ${n.iron}mg iron, and ${n.fibre}g fibre (${Math.round(n.calories)} kcal) for ${GOAL_LABELS[params.goal]}.${vitNote}`,
      };
    }),
  };
}

export async function chatWithBowlBuddy(
  message: string,
  currentBowlIds: string[] = []
): Promise<{
  content: string;
  recommended_bowl_ids: string[];
  suggested_ingredient_ids: string[];
  source: "gemini" | "grounded_engine";
}> {
  const bowls = getHydratedPresetBowls();
  const validBowlIds = new Set(bowls.map((b) => b.id));
  const validIngIds = new Set(INGREDIENTS.map((i) => i.id));

  const ai = getGeminiClient();
  if (ai) {
    try {
      const context = buildGroundingContext(currentBowlIds);
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: message,
        config: {
          systemInstruction:
            "You are BowlBuddy, Swiggy StudyBowl's sharp, approachable nutrition and budget companion for college students in India.\n" +
            "STRICT RULES:\n" +
            "1. Never invent prices or nutrition numbers. Use ONLY exact numbers from the authoritative database below.\n" +
            "2. Briefly note that nutrition values are estimates based on standard serving quantities.\n" +
            "3. Keep replies concise (3-6 short lines), practical, and budget-aware. Use **bold** sparingly for bowl names and key numbers.\n" +
            "4. Populate recommended_bowl_ids and suggested_ingredient_ids ONLY with valid IDs from the database when actionable.\n\n" +
            context,
          responseMimeType: "application/json",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "Concise student-friendly reply grounded strictly in database figures.",
              },
              recommended_bowl_ids: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              suggested_ingredient_ids: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ["reply", "recommended_bowl_ids", "suggested_ingredient_ids"],
          },
        },
      });

      const raw = response.text?.trim();
      if (raw) {
        const parsed = JSON.parse(raw) as {
          reply?: string;
          recommended_bowl_ids?: string[];
          suggested_ingredient_ids?: string[];
        };
        return {
          content: parsed.reply || "Tell me your budget or nutrient goal and I will suggest a bowl.",
          recommended_bowl_ids: (parsed.recommended_bowl_ids || [])
            .filter((id) => validBowlIds.has(id))
            .slice(0, 3),
          suggested_ingredient_ids: (parsed.suggested_ingredient_ids || [])
            .filter((id) => validIngIds.has(id))
            .slice(0, 4),
          source: "gemini",
        };
      }
    } catch (err) {
      console.error("[StudyBowl] BowlBuddy Gemini fallback triggered:", err);
    }
  }

  // Deterministic grounded rule-based fallback
  const text = message.toLowerCase();
  const budgetMatch = text.match(/(?:under|below|within|rs\.?|₹)\s*(\d{2,3})/);
  const budget = budgetMatch ? Number(budgetMatch[1]) : null;

  if (
    currentBowlIds.length > 0 &&
    ["my bowl", "current bowl", "improve", "missing", "balance", "review", "swap"].some((k) =>
      text.includes(k)
    )
  ) {
    const { totalPrice, nutrition } = computeNutrition(currentBowlIds);
    const suggestions: string[] = [];
    const notes: string[] = [];

    if (nutrition.protein < 15) {
      if (!currentBowlIds.includes("prot_soya")) {
        suggestions.push("prot_soya");
        notes.push(
          "• **Boost protein affordably:** Add **Pepper Masala Soya Chunks** (+₹22) for +16.5g protein and +2.8mg iron."
        );
      } else if (!currentBowlIds.includes("prot_chickpeas")) {
        suggestions.push("prot_chickpeas");
        notes.push(
          "• **Add plant protein & fibre:** **Spiced Kabuli Chickpeas** (+₹25) bring +7.1g protein and +6.0g fibre."
        );
      }
    }

    if (nutrition.iron >= 2.5 && nutrition.vitamin_c < 15) {
      suggestions.push("ext_lime_herbs");
      notes.push(
        "• **Unlock iron absorption:** Add **Fresh Coriander & Lime** (+₹6, +9mg vitamin C) or **Steamed Crunch Broccoli** (+₹24, +58mg vitamin C)."
      );
    }

    if (nutrition.fibre < 6 && !currentBowlIds.includes("ext_flax_chia")) {
      suggestions.push("ext_flax_chia");
      notes.push(
        "• **Steady study energy:** **Flax & Chia Seed Blend** (+₹14) adds +3.1g soluble fibre and plant omega-3s."
      );
    }

    if (
      currentBowlIds.includes("prot_paneer") &&
      (text.includes("cheap") || text.includes("budget") || text.includes("swap"))
    ) {
      suggestions.push("prot_tofu");
      notes.push(
        "• **Smart swap:** Replacing **Tandoori Grilled Paneer** (₹42, 13.5g protein) with **Crispy Garlic Tofu** (₹35, 12.8g protein, 2.4mg iron) saves ₹7 and trims fat."
      );
    }

    if (notes.length === 0) {
      suggestions.push("ext_pumpkin_seeds");
      notes.push(
        "• Your bowl is well balanced! Sprinkle **Roasted Pumpkin Seeds** (+₹18) for +4.5g protein and +1.3mg iron."
      );
    }

    return {
      content: `Reviewing your current custom bowl (**₹${totalPrice}**, ~${Math.round(nutrition.calories)} kcal, **${nutrition.protein}g protein**, **${nutrition.iron}mg iron**, **${nutrition.fibre}g fibre**):\n\n${notes.join("\n")}\n\n*(Estimates based on standard serving portions.)*`,
      recommended_bowl_ids: [],
      suggested_ingredient_ids: suggestions.slice(0, 3),
      source: "grounded_engine",
    };
  }

  if (text.includes("exam") || text.includes("combo") || text.includes("week")) {
    const picks = ["bowl_study", "bowl_iron", "bowl_comfort"]
      .map((id) => bowls.find((b) => b.id === id))
      .filter((b): b is PresetBowl => Boolean(b));
    const comboCost = picks.reduce((sum, p) => sum + p.price, 0);
    const lines = picks.map(
      (p) =>
        `• **${p.name}** — **₹${p.price}** (~${Math.round(p.nutrition.calories)} kcal, ${p.nutrition.protein}g protein, ${p.nutrition.iron}mg iron)`
    );
    return {
      content: `Here is an affordable **3-Meal Exam Week Rotation** (Total **₹${comboCost}** across 3 meals):\n\n${lines.join("\n")}\n\nPairs slow-release brown rice and foxtail millet with iron + vitamin C to prevent afternoon slumps. *(Serving estimates.)*`,
      recommended_bowl_ids: picks.map((p) => p.id),
      suggested_ingredient_ids: [],
      source: "grounded_engine",
    };
  }

  if (text.includes("swap") || text.includes("substitut") || text.includes("cheap")) {
    return {
      content:
        "Best **protein-per-rupee swaps** from our ingredient list:\n\n" +
        "• **Pepper Masala Soya Chunks** — **₹22** for **16.5g protein** & **2.8mg iron**\n" +
        "• **Herb-Peppered Boiled Eggs (2)** — **₹24** for **12.6g protein** & choline\n" +
        "• **Spiced Kabuli Chickpeas** — **₹25** for **7.1g protein**, **6.0g fibre** & **2.3mg iron**\n" +
        "• **Steamed Moong Sprouts** — **₹20** for **5.8g protein** & **11mg vitamin C**\n\n" +
        "Swapping Tandoori Paneer (₹42) for Soya Chunks (₹22) saves **₹20** while adding +3g protein! *(Serving estimates.)*",
      recommended_bowl_ids: ["bowl_protein"],
      suggested_ingredient_ids: ["prot_soya", "prot_chickpeas", "prot_sprouts"],
      source: "grounded_engine",
    };
  }

  let filtered = bowls;
  if (budget !== null) {
    const under = bowls.filter((b) => b.price <= budget);
    if (under.length > 0) filtered = under;
  }

  let focusLabel = "balanced student";
  if (text.includes("iron")) {
    filtered = [...filtered].sort((a, b) => b.nutrition.iron - a.nutrition.iron);
    focusLabel = "iron-rich";
  } else if (text.includes("protein")) {
    filtered = [...filtered].sort((a, b) => b.nutrition.protein - a.nutrition.protein);
    focusLabel = "high-protein";
  } else if (text.includes("fibre") || text.includes("fiber")) {
    filtered = [...filtered].sort((a, b) => b.nutrition.fibre - a.nutrition.fibre);
    focusLabel = "high-fibre";
  } else {
    filtered = [...filtered].sort(
      (a, b) =>
        b.nutrition.protein +
        b.nutrition.iron * 2 +
        b.nutrition.fibre -
        (a.nutrition.protein + a.nutrition.iron * 2 + a.nutrition.fibre)
    );
  }

  const topPicks = filtered.slice(0, 2);
  const lines = topPicks.map((p) => {
    const n = p.nutrition;
    return `• **${p.name}** — **₹${p.price}** | ~${Math.round(n.calories)} kcal, **${n.protein}g protein**, **${n.iron}mg iron**, ${n.fibre}g fibre`;
  });

  const budgetPhrase = budget ? ` under ₹${budget}` : "";
  const extraTip = text.includes("iron")
    ? "Pair spinach or chickpeas with **Fresh Coriander & Lime** (₹6, +9mg vitamin C) to boost plant-iron absorption."
    : "You can tap Customise on any bowl to tweak ingredients while watching calories, macros, and cost update live.";

  return {
    content: `Top ${focusLabel} picks${budgetPhrase}:\n\n${lines.join("\n")}\n\n${extraTip} *(Nutritional values are serving estimates.)*`,
    recommended_bowl_ids: topPicks.map((p) => p.id),
    suggested_ingredient_ids: text.includes("iron")
      ? ["ext_lime_herbs", "veg_spinach"]
      : INGREDIENT_MAP["prot_soya"] && text.includes("protein")
        ? ["prot_soya"]
        : [],
    source: "grounded_engine",
  };
}
