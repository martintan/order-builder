"use client";

import { useState } from "react";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { cn } from "@workspace/ui/lib/utils";
import { formatCurrency } from "@workspace/lib/utils";
import type { Addon, AddonSelection } from "@workspace/lib/types/order";
import { API } from "@/lib/api";

interface AddonSelectorProps {
  addons: Addon[];
  addonSelections: AddonSelection[];
  onToggle: (addonId: number, checked: boolean) => void;
  onQuantityChange: (addonId: number, delta: number) => void;
  isManage: boolean;
  onAddonPriceUpdated: (updated: Addon) => void;
}

export function AddonSelector({
  addons,
  addonSelections,
  onToggle,
  onQuantityChange,
  isManage,
  onAddonPriceUpdated,
}: AddonSelectorProps) {
  const [editingAddonId, setEditingAddonId] = useState<number | null>(null);
  const [editPriceValue, setEditPriceValue] = useState("");

  async function saveAddonPrice(addonId: number) {
    const price = parseFloat(editPriceValue);
    if (isNaN(price) || price < 0) {
      setEditingAddonId(null);
      return;
    }
    const res = await fetch(`${API}/products/addons/${addonId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly_price: price }),
    });
    if (res.ok) {
      const updated: Addon = await res.json();
      onAddonPriceUpdated(updated);
    }
    setEditingAddonId(null);
  }

  return (
    <div>
      <h2 className="text-lg font-medium text-muted-foreground mb-4">
        Add-ons
      </h2>
      <div className="space-y-3">
        {addons.map((addon) => {
          const sel = addonSelections.find((a) => a.addon_id === addon.id);
          const isSelected = !!sel;

          return (
            <div
              key={addon.id}
              className={cn(
                "flex items-center gap-6 rounded-lg border p-5 transition-colors",
                isSelected
                  ? "border-primary/50 bg-primary/5"
                  : "border-border",
              )}
            >
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <Checkbox
                  id={`addon-${addon.id}`}
                  checked={isSelected}
                  onCheckedChange={(checked) =>
                    onToggle(addon.id, checked === true)
                  }
                  className="mt-1"
                />
                <div className="min-w-0">
                  <label
                    htmlFor={`addon-${addon.id}`}
                    className="font-medium cursor-pointer"
                  >
                    {addon.name}
                  </label>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Optional add-on for your subscription.
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-2xl font-bold">
                  {editingAddonId === addon.id ? (
                    <>
                      $
                      <input
                        type="text"
                        inputMode="decimal"
                        autoFocus
                        value={editPriceValue}
                        onChange={(e) => {
                          if (/^\d*\.?\d{0,2}$/.test(e.target.value)) {
                            setEditPriceValue(e.target.value);
                          }
                        }}
                        onBlur={() => saveAddonPrice(addon.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveAddonPrice(addon.id);
                          if (e.key === "Escape") setEditingAddonId(null);
                        }}
                        className="bg-transparent outline-none border-none w-20 text-2xl font-bold p-0 text-right [appearance:textfield]"
                      />
                    </>
                  ) : (
                    formatCurrency(addon.monthly_price)
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  per unit / month
                </div>
                {isManage && editingAddonId !== addon.id && (
                  <button
                    type="button"
                    className="text-xs text-muted-foreground hover:text-foreground mt-1 inline-flex items-center gap-1"
                    onClick={() => {
                      setEditPriceValue(String(addon.monthly_price));
                      setEditingAddonId(addon.id);
                    }}
                  >
                    &#x270E; Edit pricing
                  </button>
                )}
              </div>

              {isSelected && (
                <div className="shrink-0 text-center">
                  <div className="text-xs text-muted-foreground mb-1.5">
                    Qty
                  </div>
                  <div className="inline-flex items-center border rounded-md">
                    <button
                      type="button"
                      onClick={() => onQuantityChange(addon.id, -1)}
                      className="px-2.5 py-1 text-muted-foreground hover:text-foreground border-r"
                    >
                      &minus;
                    </button>
                    <span className="px-4 py-1 text-sm font-medium min-w-[3rem]">
                      {sel!.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onQuantityChange(addon.id, 1)}
                      className="px-2.5 py-1 text-muted-foreground hover:text-foreground border-l"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
