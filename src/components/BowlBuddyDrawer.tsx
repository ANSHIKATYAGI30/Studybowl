import React, { useEffect, useRef, useState } from "react";
import { Plus, RotateCcw, Send, Sparkles, X } from "lucide-react";
import type { ChatMessage, Ingredient, PresetBowl } from "../shared/types";

interface BowlBuddyDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  presetBowls: PresetBowl[];
  ingredients: Ingredient[];
  currentBuilderIds: string[];
  onSendMessage: (text: string) => Promise<void>;
  onResetChat: () => Promise<void>;
  onAddBowlToCart: (bowl: PresetBowl) => void;
  onAddIngredientToBuilder: (ingredientId: string) => void;
}

const SUGGESTED_PROMPTS = [
  "Suggest a filling lunch under ₹120 with good protein",
  "How can I improve my current custom bowl?",
  "Give me a 3-day exam week meal combo",
  "What are cheap protein swaps for paneer?",
  "Best iron-rich bowl with vitamin C",
];

function renderSafeBoldMarkdown(text: string) {
  return text.split("\n").map((line, i) => {
    const segments = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={i} className={line.trim() === "" ? "h-2" : "leading-relaxed"}>
        {segments.map((segment, idx) =>
          segment.startsWith("**") && segment.endsWith("**") ? (
            <strong key={idx} className="font-semibold text-[#282C3F]">
              {segment.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{segment}</span>
          )
        )}
      </p>
    );
  });
}

export const BowlBuddyDrawer: React.FC<BowlBuddyDrawerProps> = ({
  isOpen,
  onClose,
  messages,
  presetBowls,
  ingredients,
  currentBuilderIds,
  onSendMessage,
  onResetChat,
  onAddBowlToCart,
  onAddIngredientToBuilder,
}) => {
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const bowlMap = new Map(presetBowls.map((b) => [b.id, b]));
  const ingMap = new Map(ingredients.map((i) => [i.id, i]));

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setInput("");
    setChatError("");
    setSending(true);
    try {
      await onSendMessage(trimmed);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "BowlBuddy is temporarily unavailable.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#282C3F]/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="BowlBuddy AI Nutrition Companion"
    >
      <div className="w-full max-w-md bg-[#FFF9F3] h-full flex flex-col border-l border-[#282C3F]/10 shadow-2xl">
        {/* Header */}
        <div className="bg-[#282C3F] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FC8019] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold leading-tight">BowlBuddy</h2>
              <p className="text-[11px] text-white/75">
                Grounded in StudyBowl’s nutrition &amp; price database
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onResetChat}
              title="Reset conversation"
              aria-label="Reset conversation"
              className="p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close BowlBuddy"
              className="p-2 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Custom Bowl Context Strip */}
        {currentBuilderIds.length > 0 && (
          <div className="bg-[#FFF0E2] px-5 py-2.5 text-xs text-[#282C3F] border-b border-[#282C3F]/8 flex items-center justify-between gap-2">
            <span>
              Custom bowl loaded (
              <span className="font-mono tabular-nums font-semibold">
                {currentBuilderIds.length}
              </span>{" "}
              ingredients)
            </span>
            <button
              type="button"
              onClick={() => handleSend("How can I improve my current custom bowl?")}
              className="font-semibold text-[#FC8019] hover:underline whitespace-nowrap cursor-pointer"
            >
              Review Bowl
            </button>
          </div>
        )}

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] space-y-1 ${
                    isUser
                      ? "bg-[#282C3F] text-white rounded-br-sm"
                      : "bg-white border border-[#282C3F]/8 text-[#282C3F] rounded-bl-sm"
                  }`}
                >
                  {isUser ? msg.content : renderSafeBoldMarkdown(msg.content)}
                </div>

                {/* Actionable Bowl Recommendations */}
                {!isUser && msg.recommended_bowl_ids.length > 0 && (
                  <div className="mt-2 space-y-2 w-[90%]">
                    {msg.recommended_bowl_ids.map((bid) => {
                      const bowl = bowlMap.get(bid);
                      if (!bowl) return null;
                      return (
                        <div
                          key={bowl.id}
                          className="bg-white border border-[#282C3F]/10 rounded-xl p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#282C3F] truncate">
                              {bowl.name}
                            </div>
                            <div className="font-mono tabular-nums text-[11px] text-[#636778] mt-0.5">
                              ₹{bowl.price} · {bowl.nutrition.protein}g P · {bowl.nutrition.iron}mg
                              Fe
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddBowlToCart(bowl)}
                            className="shrink-0 inline-flex items-center gap-1 bg-[#FC8019] hover:bg-[#E26B0B] text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" /> Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Actionable Ingredient Swaps/Additions */}
                {!isUser && msg.suggested_ingredient_ids.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 max-w-[90%]">
                    {msg.suggested_ingredient_ids.map((iid) => {
                      const ing = ingMap.get(iid);
                      if (!ing) return null;
                      return (
                        <button
                          key={ing.id}
                          type="button"
                          onClick={() => onAddIngredientToBuilder(ing.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold bg-[#FFF0E2] hover:bg-[#FFE2C7] text-[#282C3F] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 text-[#FC8019]" />
                          {ing.name} (₹{ing.price})
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {sending && (
            <div className="bg-white border border-[#282C3F]/8 rounded-2xl px-4 py-2.5 text-xs text-[#636778] w-fit">
              Checking prices and nutrition...
            </div>
          )}

          {chatError && (
            <p role="alert" className="text-xs font-semibold text-rose-700">
              {chatError}
            </p>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="px-4 py-2.5 border-t border-[#282C3F]/8 bg-white flex gap-2 overflow-x-auto no-scrollbar">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              className="shrink-0 text-[11px] font-medium bg-[#FFF9F3] hover:bg-[#FFF0E2] text-[#282C3F] px-3 py-1.5 rounded-lg border border-[#282C3F]/10 transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="p-3.5 bg-white border-t border-[#282C3F]/8 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about budget meals, protein, iron..."
            aria-label="Message BowlBuddy"
            className="flex-1 bg-[#FFF9F3] border border-[#282C3F]/15 rounded-xl px-3.5 py-2.5 text-sm text-[#282C3F] placeholder:text-[#636778]/70 focus:border-[#FC8019]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="p-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E26B0B] disabled:opacity-50 text-white transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
