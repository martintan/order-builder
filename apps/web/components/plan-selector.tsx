"use client";

import { useState } from "react";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import { cn } from "@workspace/ui/lib/utils";
import { formatCurrency } from "@workspace/lib/utils";
import type { Plan } from "@workspace/lib/types/order";
import { API } from "@/lib/api";

interface PlanSelectorProps {
  plans: Plan[];
  selectedPlanId: string;
  onSelect: (planId: string) => void;
  isManage: boolean;
  onPlanPriceUpdated: (updated: Plan) => void;
}

export function PlanSelector({
  plans,
  selectedPlanId,
  onSelect,
  isManage,
  onPlanPriceUpdated,
}: PlanSelectorProps) {
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [editPriceValue, setEditPriceValue] = useState("");

  async function savePlanPrice(planId: number) {
    const price = parseFloat(editPriceValue);
    if (isNaN(price) || price < 0) {
      setEditingPlanId(null);
      return;
    }
    const res = await fetch(`${API}/products/plans/${planId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly_price: price }),
    });
    if (res.ok) {
      const updated: Plan = await res.json();
      onPlanPriceUpdated(updated);
    }
    setEditingPlanId(null);
  }

  return (
    <div>
      <h2 className="text-lg font-medium text-muted-foreground mb-4">
        Select plan
      </h2>
      <RadioGroup
        value={selectedPlanId}
        onValueChange={onSelect}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {[...plans]
          .sort((a, b) => Number(a.monthly_price) - Number(b.monthly_price))
          .map((plan) => (
            <label
              key={plan.id}
              htmlFor={`plan-${plan.id}`}
              className={cn(
                "relative flex flex-col gap-2 rounded-lg border p-5 cursor-pointer transition-colors hover:border-primary/50",
                selectedPlanId === String(plan.id)
                  ? "border-primary bg-primary/5"
                  : "border-border",
              )}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem
                  value={String(plan.id)}
                  id={`plan-${plan.id}`}
                />
                <span className="font-medium">{plan.name}</span>
              </div>
              <div className="text-2xl font-bold">
                {editingPlanId === plan.id ? (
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
                      onBlur={() => savePlanPrice(plan.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") savePlanPrice(plan.id);
                        if (e.key === "Escape") setEditingPlanId(null);
                      }}
                      onClick={(e) => e.preventDefault()}
                      className="bg-transparent outline-none border-none w-16 text-2xl font-bold p-0 [appearance:textfield]"
                    />
                  </>
                ) : (
                  formatCurrency(plan.monthly_price)
                )}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / month
                </span>
              </div>
              {isManage && editingPlanId !== plan.id && (
                <button
                  type="button"
                  className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 w-fit"
                  onClick={(e) => {
                    e.preventDefault();
                    setEditPriceValue(String(plan.monthly_price));
                    setEditingPlanId(plan.id);
                  }}
                >
                  &#x270E; Edit pricing
                </button>
              )}
            </label>
          ))}
      </RadioGroup>
    </div>
  );
}
