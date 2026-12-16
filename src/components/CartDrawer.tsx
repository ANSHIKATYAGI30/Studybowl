import React, { useState } from "react";
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type {
  CartItem,
  Ingredient,
  OrderRecord,
  PaymentMethod,
} from "../shared/types";

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  ingredients: Ingredient[];
  onUpdateQty: (uid: string, delta: number) => void;
  onRemoveItem: (uid: string) => void;
  onEditIngredients: (item: CartItem) => void;
  onPlaceOrder: (payload: {
    delivery_date: string;
    delivery_slot: string;
    hostel_address: string;
    payment_method: PaymentMethod;
  }) => Promise<OrderRecord>;
  onViewOrders: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  ingredients,
  onUpdateQty,
  onRemoveItem,
  onEditIngredients,
  onPlaceOrder,
  onViewOrders,
}) => {
  const [deliveryDate, setDeliveryDate] = useState("Today");
  const [deliverySlot, setDeliverySlot] = useState("1:00 PM – 1:30 PM");
  const [hostelAddress, setHostelAddress] = useState("Hostel Block B, Main Gate");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("Swiggy StudyPay UPI");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const ingMap = new Map(ingredients.map((i) => [i.id, i.name]));
  const subtotal = items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0);
  const deliveryFee = subtotal === 0 || subtotal >= 149 ? 0 : 15;
  const discount = subtotal >= 120 ? 15 : 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hostelAddress.trim().length < 3) {
      setError("Please enter your hostel block or campus drop location.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        delivery_date: deliveryDate,
        delivery_slot: deliverySlot,
        hostel_address: hostelAddress.trim(),
        payment_method: paymentMethod,
      });
      setConfirmedOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#282C3F]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="StudyBowl Cart and Checkout"
    >
      <div className="w-full max-w-md bg-[#FFF9F3] h-full flex flex-col border-l border-[#282C3F]/10 shadow-2xl">
        {/* Header */}
        <div className="bg-white px-6 py-4 border-b border-[#282C3F]/8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FC8019]" />
            <h2 className="font-display text-lg font-bold text-[#282C3F]">Your Cart</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmedOrder(null);
              onClose();
            }}
            aria-label="Close cart"
            className="p-2 rounded-xl hover:bg-[#FFF0E2] text-[#636778] hover:text-[#282C3F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-5 overflow-y-auto">
            <div className="w-14 h-14 rounded-2xl bg-[#1BA672]/12 text-[#1BA672] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-[#1BA672]">
                Simulated Order Confirmed
              </p>
              <h3 className="font-display text-2xl font-bold text-[#282C3F]">
                Order #{confirmedOrder.order_code}
              </h3>
              <p className="text-sm text-[#636778] max-w-xs mx-auto">
                Scheduled for <strong className="text-[#282C3F]">{confirmedOrder.delivery_date}</strong>{" "}
                ({confirmedOrder.delivery_slot}) at{" "}
                <strong className="text-[#282C3F]">{confirmedOrder.hostel_address}</strong>.
              </p>
            </div>

            <div className="w-full bg-white rounded-2xl border border-[#282C3F]/8 p-4 text-left space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#636778]">Status</span>
                <span className="font-semibold text-[#FC8019]">Preparing in Campus Kitchen</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#636778]">Payment Method</span>
                <span className="font-medium text-[#282C3F]">{confirmedOrder.payment_method}</span>
              </div>
              <div className="flex justify-between font-mono tabular-nums text-sm font-semibold text-[#282C3F] pt-2.5 border-t border-[#282C3F]/8">
                <span>Total Paid</span>
                <span>₹{confirmedOrder.total}</span>
              </div>
            </div>

            <div className="w-full flex gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                  onViewOrders();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-[#282C3F] hover:bg-[#1E2130] text-white text-sm font-semibold cursor-pointer"
              >
                View Order History
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmedOrder(null);
                  onClose();
                }}
                className="flex-1 py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2">
            <ShoppingBag className="w-10 h-10 text-[#282C3F]/25" />
            <h3 className="font-display text-lg font-bold text-[#282C3F]">Your cart is empty</h3>
            <p className="text-sm text-[#636778] max-w-xs">
              Add a recommended bowl or build your own in the Custom Bowl Builder to get started.
            </p>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Cart Items */}
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.uid}
                  className="bg-white rounded-2xl border border-[#282C3F]/8 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#FC8019]">
                        {item.item_type === "custom" ? "Custom Bowl" : "Curated Bowl"}
                      </p>
                      <h4 className="font-semibold text-sm text-[#282C3F]">{item.name}</h4>
                      <p className="text-xs text-[#636778] mt-0.5 line-clamp-2">
                        {item.ingredient_ids.map((id) => ingMap.get(id) || id).join(", ")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.uid)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#636778] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#282C3F]/8">
                    <button
                      type="button"
                      onClick={() => onEditIngredients(item)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#636778] hover:text-[#FC8019] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Edit ingredients
                    </button>

                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center border border-[#282C3F]/15 rounded-lg bg-[#FFF9F3]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.uid, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#282C3F] hover:text-[#FC8019] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 font-mono tabular-nums text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.uid, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#282C3F] hover:text-[#FC8019] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#282C3F]">
                        ₹{item.unit_price * item.quantity}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Delivery Schedule */}
            <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-4 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#282C3F]">
                Campus Delivery Details
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="cart-date" className="block text-xs font-medium text-[#636778] mb-1">
                    Delivery Date
                  </label>
                  <select
                    id="cart-date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    <option value="Today">Today</option>
                    <option value="Tomorrow">Tomorrow</option>
                    <option value="This Friday">This Friday</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="cart-slot" className="block text-xs font-medium text-[#636778] mb-1">
                    Time Slot
                  </label>
                  <select
                    id="cart-slot"
                    value={deliverySlot}
                    onChange={(e) => setDeliverySlot(e.target.value)}
                    className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    <option value="1:00 PM – 1:30 PM">1:00 PM – 1:30 PM</option>
                    <option value="7:45 PM – 8:15 PM">7:45 PM – 8:15 PM</option>
                    <option value="10:30 PM – 11:00 PM">10:30 PM – 11:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cart-address" className="block text-xs font-medium text-[#636778] mb-1">
                  Hostel or Library Drop Point
                </label>
                <input
                  id="cart-address"
                  type="text"
                  value={hostelAddress}
                  onChange={(e) => setHostelAddress(e.target.value)}
                  className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-xs font-medium text-[#282C3F]"
                  placeholder="Hostel Block B, Main Gate"
                />
              </div>

              <div>
                <label htmlFor="cart-payment" className="block text-xs font-medium text-[#636778] mb-1">
                  Simulated Payment Method
                </label>
                <select
                  id="cart-payment"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3 py-2 text-xs font-medium"
                >
                  <option value="Swiggy StudyPay UPI">Swiggy StudyPay UPI</option>
                  <option value="Campus Meal Wallet">Campus Meal Wallet</option>
                  <option value="Pay on Delivery">Pay on Delivery</option>
                </select>
              </div>
            </div>

            {/* Bill Breakdown */}
            <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-[#636778]">
                <span>Item Subtotal</span>
                <span className="font-mono tabular-nums text-[#282C3F]">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-[#636778]">
                <span>Estimated Delivery {subtotal >= 149 ? "(Free over ₹149)" : ""}</span>
                <span className="font-mono tabular-nums text-[#282C3F]">
                  {deliveryFee === 0 ? "Free" : `₹${deliveryFee}`}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1BA672] font-semibold">
                  <span>Student Saver Discount (≥ ₹120)</span>
                  <span className="font-mono tabular-nums">-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between font-mono tabular-nums text-base font-semibold text-[#282C3F] pt-2.5 border-t border-[#282C3F]/8">
                <span>To Pay</span>
                <span>₹{total}</span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-rose-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting ? "Confirming Order..." : `Place Simulated Order · ₹${total}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
