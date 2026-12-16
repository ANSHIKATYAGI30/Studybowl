import React from "react";
import {
  CalendarClock,
  ChefHat,
  Home,
  PackageCheck,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";

export type ActiveTab = "dashboard" | "catalog" | "builder" | "planner" | "orders";

interface NavbarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: "dashboard", label: "Home", icon: <Home className="w-4 h-4" /> },
  { id: "catalog", label: "Bowls", icon: <UtensilsCrossed className="w-4 h-4" /> },
  { id: "builder", label: "Build Bowl", icon: <ChefHat className="w-4 h-4" /> },
  { id: "planner", label: "Meal Plan", icon: <CalendarClock className="w-4 h-4" /> },
  { id: "orders", label: "Orders", icon: <PackageCheck className="w-4 h-4" /> },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onTabChange,
  cartCount,
  onOpenCart,
}) => {
  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FFF9F3]/95 backdrop-blur-md border-b border-[#282C3F]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange("dashboard")}
            className="font-display text-xl font-extrabold tracking-tight text-[#282C3F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Study<span className="text-[#FC8019]">Bowl</span>
          </button>

          {/* Zone 2: 5 Single-Line Text Navigation Links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#636778]"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`relative py-5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? "text-[#282C3F] font-semibold"
                      : "hover:text-[#282C3F]"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#FC8019]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#282C3F] hover:bg-[#1E2130] text-white text-sm font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#FC8019]" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="font-mono tabular-nums text-xs font-semibold text-[#FC8019]">
                  ({cartCount})
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFF9F3]/95 backdrop-blur-md border-t border-[#282C3F]/10 px-2 h-14 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] h-11 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active ? "text-[#FC8019] font-semibold" : "text-[#636778]"
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
