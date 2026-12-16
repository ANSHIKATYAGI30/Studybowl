import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { api } from "./api/client";
import { computeNutrition } from "./shared/nutritionData";
import type {
  CartItem,
  ChatMessage,
  DayOfWeek,
  Ingredient,
  MealPlanItem,
  MealSlot,
  OrderRecord,
  PaymentMethod,
  PlannerSettings,
  PresetBowl,
  SavedCustomBowl,
} from "./shared/types";
import { Navbar, type ActiveTab } from "./components/Navbar";
import { CartDrawer } from "./components/CartDrawer";
import { BowlBuddyDrawer } from "./components/BowlBuddyDrawer";
import { DashboardPage } from "./pages/DashboardPage";
import { CatalogPage } from "./pages/CatalogPage";
import { BuilderPage } from "./pages/BuilderPage";
import { PlannerPage } from "./pages/PlannerPage";
import { OrdersPage } from "./pages/OrdersPage";

export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");

  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [presetBowls, setPresetBowls] = useState<PresetBowl[]>([]);
  const [plannerSettings, setPlannerSettings] = useState<PlannerSettings>({
    weekly_budget: 850,
    daily_budget: 130,
    exam_mode: true,
  });
  const [mealPlans, setMealPlans] = useState<MealPlanItem[]>([]);
  const [savedBowls, setSavedBowls] = useState<SavedCustomBowl[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Active Custom Bowl Builder state
  const [builderIds, setBuilderIds] = useState<string[]>([
    "base_brown_rice",
    "prot_chickpeas",
    "veg_spinach",
    "ext_lime_herbs",
  ]);

  // Persistent cart in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem("studybowl_cart_v1");
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem("studybowl_cart_v1", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    api
      .bootstrap()
      .then((data) => {
        setIngredients(data.ingredients);
        setPresetBowls(data.preset_bowls);
        setPlannerSettings(data.planner_settings);
        setMealPlans(data.meal_plans);
        setSavedBowls(data.saved_custom_bowls);
        setOrders(data.orders);
        setChatMessages(data.chat_messages);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load StudyBowl data.");
      })
      .finally(() => setLoading(false));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2600);
  };

  const handleAddPresetToCart = (bowl: PresetBowl) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.item_type === "preset" && i.bowl_id === bowl.id);
      if (existing) {
        return prev.map((i) => (i.uid === existing.uid ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          uid: `preset_${bowl.id}_${Date.now()}`,
          item_type: "preset",
          bowl_id: bowl.id,
          name: bowl.name,
          quantity: 1,
          unit_price: bowl.price,
          ingredient_ids: bowl.ingredient_ids,
          nutrition: bowl.nutrition,
        },
      ];
    });
    showToast(`Added "${bowl.name}" to cart`);
  };

  const handleAddCustomToCart = (name: string, ids: string[]) => {
    const { totalPrice, nutrition } = computeNutrition(ids);
    setCart((prev) => [
      ...prev,
      {
        uid: `custom_${Date.now()}`,
        item_type: "custom",
        bowl_id: null,
        name,
        quantity: 1,
        unit_price: totalPrice,
        ingredient_ids: ids,
        nutrition,
      },
    ]);
    showToast(`Added "${name}" to cart`);
    setCartOpen(true);
  };

  const handleCustomiseBowl = (bowl: PresetBowl) => {
    setBuilderIds([...bowl.ingredient_ids]);
    setActiveTab("builder");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`Loaded "${bowl.name}" in Custom Bowl Builder`);
  };

  const handleEditCartItemIngredients = (item: CartItem) => {
    setBuilderIds([...item.ingredient_ids]);
    setCart((prev) => prev.filter((c) => c.uid !== item.uid));
    setCartOpen(false);
    setActiveTab("builder");
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast(`Editing "${item.name}" ingredients`);
  };

  const handleToggleIngredient = (id: string) => {
    setBuilderIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAddIngredientFromBuddy = (id: string) => {
    setBuilderIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setBuddyOpen(false);
    setActiveTab("builder");
    showToast("Ingredient added to your custom bowl");
  };

  const handleSaveCustomBowl = async (name: string, ids: string[]) => {
    const saved = await api.saveCustomBowl({ name, ingredient_ids: ids });
    setSavedBowls((prev) => [saved, ...prev]);
    showToast(`Saved "${saved.name}"`);
  };

  const handleDeleteSavedBowl = async (id: number) => {
    await api.deleteCustomBowl(id);
    setSavedBowls((prev) => prev.filter((b) => b.id !== id));
    showToast("Deleted saved bowl");
  };

  const handleUpdateCartQty = (uid: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.uid === uid ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (uid: string) => {
    setCart((prev) => prev.filter((item) => item.uid !== uid));
  };

  const handlePlaceOrder = async (payload: {
    delivery_date: string;
    delivery_slot: string;
    hostel_address: string;
    payment_method: PaymentMethod;
  }) => {
    const order = await api.createOrder({
      items: cart.map(({ uid: _uid, ...rest }) => rest),
      ...payload,
    });
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    return order;
  };

  const handleOrderPlanItem = (plan: MealPlanItem) => {
    const preset = presetBowls.find((b) => b.id === plan.bowl_id);
    if (preset) {
      handleAddPresetToCart(preset);
      setCartOpen(true);
      return;
    }
    if (plan.custom_ingredients.length > 0) {
      handleAddCustomToCart(plan.bowl_name, plan.custom_ingredients);
    }
  };

  const handleReorder = (order: OrderRecord) => {
    const restored: CartItem[] = order.items.map((item, idx) => ({
      ...item,
      uid: `reorder_${Date.now()}_${idx}`,
    }));
    setCart((prev) => [...prev, ...restored]);
    setCartOpen(true);
    showToast(`Added Order #${order.order_code} to cart`);
  };

  const handleSendChat = async (text: string) => {
    const tempUser: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: text,
      recommended_bowl_ids: [],
      suggested_ingredient_ids: [],
      source: "user",
      created_at: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, tempUser]);
    const reply = await api.sendChat({
      message: text,
      current_bowl_ingredient_ids: builderIds,
    });
    setChatMessages((prev) => [...prev, reply]);
  };

  const handleResetChat = async () => {
    const fresh = await api.resetChat();
    setChatMessages(fresh);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col items-center justify-center p-6">
        <div className="font-display text-2xl font-extrabold text-[#282C3F]">
          Study<span className="text-[#FC8019]">Bowl</span>
        </div>
        <p className="text-sm text-[#636778] mt-2">Preparing your campus kitchen...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center p-6">
        <div className="max-w-md bg-white rounded-2xl border border-[#282C3F]/10 p-6 text-center space-y-3">
          <h1 className="font-display text-xl font-bold text-[#282C3F]">
            Could not load StudyBowl
          </h1>
          <p className="text-sm text-[#636778]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-sm font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen bg-[#FFF9F3] pb-24 md:pb-16 flex flex-col">
      <Navbar
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {activeTab === "dashboard" && (
          <DashboardPage
            presetBowls={presetBowls}
            mealPlans={mealPlans}
            plannerSettings={plannerSettings}
            onNavigate={setActiveTab}
            onAddToCart={handleAddPresetToCart}
            onCustomiseBowl={handleCustomiseBowl}
            onFetchRecommendations={api.getRecommendations}
            onOpenBowlBuddy={() => setBuddyOpen(true)}
          />
        )}

        {activeTab === "catalog" && (
          <CatalogPage
            bowls={presetBowls}
            onAddToCart={handleAddPresetToCart}
            onCustomiseBowl={handleCustomiseBowl}
          />
        )}

        {activeTab === "builder" && (
          <BuilderPage
            ingredients={ingredients}
            selectedIds={builderIds}
            savedBowls={savedBowls}
            onToggleIngredient={handleToggleIngredient}
            onSetSelectedIds={setBuilderIds}
            onAddCustomToCart={handleAddCustomToCart}
            onSaveCustomBowl={handleSaveCustomBowl}
            onDeleteSavedBowl={handleDeleteSavedBowl}
            onAskBowlBuddyReview={() => {
              setBuddyOpen(true);
              void handleSendChat("How can I improve my current custom bowl?");
            }}
          />
        )}

        {activeTab === "planner" && (
          <PlannerPage
            mealPlans={mealPlans}
            settings={plannerSettings}
            presetBowls={presetBowls}
            savedCustomBowls={savedBowls}
            onUpdateSettings={async (s) => {
              const updated = await api.updatePlannerSettings(s);
              setPlannerSettings(updated);
              showToast("Updated weekly budget settings");
            }}
            onAddPlanItem={async (payload: {
              day_of_week: DayOfWeek;
              meal_slot: MealSlot;
              meal_time: string;
              bowl_id: string | null;
              bowl_name: string;
              custom_ingredients: string[];
            }) => {
              const created = await api.addMealPlanItem(payload);
              setMealPlans((prev) => [...prev, created]);
              showToast(`Scheduled "${created.bowl_name}" for ${created.day_of_week}`);
            }}
            onUpdatePlanItem={async (id, payload) => {
              const updated = await api.updateMealPlanItem(id, payload);
              setMealPlans((prev) => prev.map((m) => (m.id === id ? updated : m)));
            }}
            onDeletePlanItem={async (id) => {
              await api.deleteMealPlanItem(id);
              setMealPlans((prev) => prev.filter((m) => m.id !== id));
              showToast("Cancelled scheduled meal");
            }}
            onOrderPlanItem={handleOrderPlanItem}
          />
        )}

        {activeTab === "orders" && <OrdersPage orders={orders} onReorder={handleReorder} />}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-4 text-xs text-[#636778] flex flex-wrap items-center justify-between gap-2 border-t border-[#282C3F]/8 mt-16">
        <span>Swiggy StudyBowl · Eat better. Spend smarter. Study stronger.</span>
        <span>Nutritional figures are serving estimates for student meal planning.</span>
      </footer>

      {/* Floating BowlBuddy Companion Launcher */}
      <button
        type="button"
        onClick={() => setBuddyOpen(true)}
        className="fixed bottom-18 md:bottom-6 right-5 z-30 inline-flex items-center gap-2 bg-[#282C3F] hover:bg-[#1E2130] text-white px-4 py-3 rounded-xl shadow-lg transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
      >
        <Sparkles className="w-4 h-4 text-[#FC8019]" />
        <span className="text-xs font-semibold whitespace-nowrap">BowlBuddy AI</span>
      </button>

      {/* Slide-Over Drawers */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        ingredients={ingredients}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onEditIngredients={handleEditCartItemIngredients}
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => setActiveTab("orders")}
      />

      <BowlBuddyDrawer
        isOpen={buddyOpen}
        onClose={() => setBuddyOpen(false)}
        messages={chatMessages}
        presetBowls={presetBowls}
        ingredients={ingredients}
        currentBuilderIds={builderIds}
        onSendMessage={handleSendChat}
        onResetChat={handleResetChat}
        onAddBowlToCart={handleAddPresetToCart}
        onAddIngredientToBuilder={handleAddIngredientFromBuddy}
      />

      {/* Transient Confirmation Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-18 md:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#282C3F] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
