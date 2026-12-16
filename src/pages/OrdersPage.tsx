import React from "react";
import { RefreshCw } from "lucide-react";
import type { OrderRecord } from "../shared/types";

interface OrdersPageProps {
  orders: OrderRecord[];
  onReorder: (order: OrderRecord) => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({ orders, onReorder }) => {
  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold text-[#FC8019]">Past &amp; Active Deliveries</p>
        <h1 className="font-display text-3xl font-bold text-[#282C3F] mt-1">Order History</h1>
        <p className="text-sm text-[#636778] mt-1">
          Review your scheduled campus orders, nutrition summaries, and reorder favourites in one
          click.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#282C3F]/8 p-12 text-center space-y-2">
          <p className="font-display text-lg font-bold text-[#282C3F]">No orders placed yet</p>
          <p className="text-sm text-[#636778]">
            Add a recommended or custom bowl to your cart and place a simulated campus order.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.id}
              className="bg-white rounded-2xl border border-[#282C3F]/8 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#282C3F]/8">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#636778]">
                    <span className="font-mono tabular-nums font-semibold text-[#282C3F]">
                      Order #{order.order_code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        order.status === "Delivered" ? "text-[#1BA672]" : "text-[#FC8019]"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#636778] mt-1">
                    {order.delivery_date} · {order.delivery_slot} · {order.hostel_address}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onReorder(order)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFF0E2] hover:bg-[#FFE2C7] text-[#282C3F] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#FC8019]" />
                  Reorder
                </button>
              </div>

              <div className="divide-y divide-[#282C3F]/6">
                {order.items.map((item, idx) => (
                  <div
                    key={`${order.id}-${idx}`}
                    className="py-2 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-mono tabular-nums font-semibold text-[#282C3F] mr-2">
                        {item.quantity}×
                      </span>
                      <span className="font-medium text-[#282C3F]">{item.name}</span>
                      <span className="font-mono tabular-nums text-xs text-[#636778] ml-2">
                        ({Math.round(item.nutrition.calories)} kcal · {item.nutrition.protein}g P ·{" "}
                        {item.nutrition.iron}mg Fe)
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-[#282C3F] shrink-0">
                      ₹{item.unit_price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#282C3F]/8 flex flex-wrap items-center justify-between gap-2 text-xs text-[#636778]">
                <span>
                  Payment: <strong className="text-[#282C3F]">{order.payment_method}</strong>
                  {order.discount > 0 && ` · Saved ₹${order.discount}`}
                </span>
                <span className="font-mono tabular-nums text-base font-semibold text-[#282C3F]">
                  Total ₹{order.total}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
