"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { Checkbox } from "@workspace/ui/components/checkbox";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Separator } from "@workspace/ui/components/separator";
import { useManagementMode } from "./management-context";
import { usePlanContext } from "./plan-context";
import {
  formatCurrency,
  addMonths,
  formatDateDisplay,
} from "@workspace/lib/utils";
import type {
  Product,
  Plan,
  Addon,
  AddonSelection,
  PriceBreakdown,
} from "@workspace/lib/types/order";

const API = "/api";

export function OrderBuilder() {
  const mode = useManagementMode();
  const isManage = mode === "manage";
  const {
    customerName,
    setCustomerName,
    selectedPlanId,
    setSelectedPlanId,
    startDate,
    setStartDate,
    contractLength,
    setContractLength,
    addonSelections,
    setAddonSelections,
    resetSession,
  } = usePlanContext();

  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [editingAddonId, setEditingAddonId] = useState<number | null>(null);
  const [editPriceValue, setEditPriceValue] = useState("");

  const [plans, setPlans] = useState<Plan[]>([]);
  const [addons, setAddons] = useState<Addon[]>([]);

  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const endDate = useMemo(
    () => addMonths(startDate, Number(contractLength)),
    [startDate, contractLength],
  );

  useEffect(() => {
    fetch(`${API}/products/`)
      .then((r) => r.json())
      .then((products: Product[]) => {
        if (products.length === 0) return;
        const productId = products[0].id;
        return Promise.all([
          fetch(`${API}/products/${productId}/plans`).then((r) => r.json()),
          fetch(`${API}/products/${productId}/addons`).then((r) => r.json()),
        ]);
      })
      .then((result) => {
        if (result) {
          const [p, a] = result;
          setPlans(p);
          setAddons(a);
        }
      });
  }, []);

  const addonSelectionsKey = JSON.stringify(addonSelections);

  useEffect(() => {
    if (!selectedPlanId) {
      setPriceBreakdown(null);
      return;
    }
    const addons = addonSelections.filter((a) => a.quantity > 0);
    fetch(`${API}/orders/calculate-price`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: Number(selectedPlanId),
        contract_length_months: Number(contractLength),
        addons,
      }),
    })
      .then((res) => res.json())
      .then(setPriceBreakdown);
  }, [selectedPlanId, contractLength, addonSelectionsKey]);

  function toggleAddon(addonId: number, checked: boolean) {
    setAddonSelections((prev) => {
      if (checked) return [...prev, { addon_id: addonId, quantity: 1 }];
      return prev.filter((a) => a.addon_id !== addonId);
    });
  }

  function updateAddonQty(addonId: number, delta: number) {
    setAddonSelections((prev) =>
      prev.map((a) =>
        a.addon_id === addonId
          ? { ...a, quantity: Math.max(1, a.quantity + delta) }
          : a,
      ),
    );
  }

  async function submitOrder() {
    if (!selectedPlanId || !customerName || !startDate) return;
    setSubmitting(true);
    await fetch(`${API}/orders/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name: customerName,
        start_date: startDate,
        contract_length_months: Number(contractLength),
        plan_id: Number(selectedPlanId),
        addons: addonSelections.filter((a) => a.quantity > 0),
      }),
    });
    setSubmitting(false);
    setSubmitted(true);
  }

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
      setPlans((prev) =>
        prev.map((p) =>
          p.id === planId ? { ...p, monthly_price: updated.monthly_price } : p,
        ),
      );
    }
    setEditingPlanId(null);
  }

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
      setAddons((prev) =>
        prev.map((a) =>
          a.id === addonId ? { ...a, monthly_price: updated.monthly_price } : a,
        ),
      );
    }
    setEditingAddonId(null);
  }

  if (submitted) {
    return (
      <Card className="max-w-md mx-auto mt-20">
        <CardContent className="text-center py-10">
          <h2 className="text-2xl font-semibold text-green-600 mb-2">
            Order Placed!
          </h2>
          <p className="text-muted-foreground mb-6">
            Your order has been successfully submitted.
          </p>
          <Button
            onClick={() => {
              resetSession();
              setSubmitted(false);
            }}
          >
            New Order
          </Button>
        </CardContent>
      </Card>
    );
  }

  const selectedPlan = plans.find((p) => p.id === Number(selectedPlanId));

  return (
    <div className="flex flex-col md:flex-row gap-8 md:items-start">
      <div className="flex-1 min-w-0 space-y-8">
        <div>
          <h2 className="text-lg font-medium text-muted-foreground mb-4">
            Customer name
          </h2>
          <Input
            id="customer-name"
            placeholder="Enter customer name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="max-w-sm"
          />
        </div>

        {plans.length > 0 && (
          <div>
            <h2 className="text-lg font-medium text-muted-foreground mb-4">
              Select plan
            </h2>
            <RadioGroup
              value={selectedPlanId}
              onValueChange={setSelectedPlanId}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {[...plans]
                .sort(
                  (a, b) => Number(a.monthly_price) - Number(b.monthly_price),
                )
                .map((plan) => (
                  <label
                    key={plan.id}
                    htmlFor={`plan-${plan.id}`}
                    className={`relative flex flex-col gap-2 rounded-lg border p-5 cursor-pointer transition-colors hover:border-primary/50 ${
                      selectedPlanId === String(plan.id)
                        ? "border-primary bg-primary/5"
                        : "border-border"
                    }`}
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
                          setEditingAddonId(null);
                        }}
                      >
                        &#x270E; Edit pricing
                      </button>
                    )}
                  </label>
                ))}
            </RadioGroup>
          </div>
        )}

        {selectedPlanId && (
          <div>
            <h2 className="text-lg font-medium text-muted-foreground mb-4">
              Deal structure
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="start-date">Start date</Label>
                <Input
                  id="start-date"
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Contract period</Label>
                <Select
                  value={contractLength}
                  onValueChange={setContractLength}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 3, 6, 12, 24, 36].map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {m} month{m > 1 ? "s" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>End date</Label>
                <Input
                  value={endDate ? formatDateDisplay(endDate) : ""}
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>
          </div>
        )}

        {selectedPlanId && addons.length > 0 && (
          <div>
            <h2 className="text-lg font-medium text-muted-foreground mb-4">
              Add-ons
            </h2>
            <div className="space-y-3">
              {addons.map((addon) => {
                const sel = addonSelections.find(
                  (a) => a.addon_id === addon.id,
                );
                const isSelected = !!sel;

                return (
                  <div
                    key={addon.id}
                    className={`flex items-center gap-6 rounded-lg border p-5 transition-colors ${
                      isSelected
                        ? "border-primary/50 bg-primary/5"
                        : "border-border"
                    }`}
                  >
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <Checkbox
                        id={`addon-${addon.id}`}
                        checked={isSelected}
                        onCheckedChange={(checked) =>
                          toggleAddon(addon.id, checked === true)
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
                            setEditingPlanId(null);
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
                            onClick={() => updateAddonQty(addon.id, -1)}
                            className="px-2.5 py-1 text-muted-foreground hover:text-foreground border-r"
                          >
                            &minus;
                          </button>
                          <span className="px-4 py-1 text-sm font-medium min-w-[3rem]">
                            {sel!.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateAddonQty(addon.id, 1)}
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
        )}
      </div>

      <div className="w-full md:w-80 md:shrink-0 md:sticky md:top-8 space-y-4">
        {priceBreakdown && (
          <div>
            <h2 className="text-lg font-medium text-muted-foreground mb-4">
              Cost summary
            </h2>
            <Card>
              <CardContent className="py-0">
                <div className="flex items-end justify-between py-4">
                  <div>
                    <div className="font-medium">
                      {priceBreakdown.plan_name}
                    </div>
                    <Badge variant="secondary" className="mt-1 text-xs">
                      Plan
                    </Badge>
                  </div>
                  <div className="text-right font-semibold">
                    {formatCurrency(
                      Number(priceBreakdown.plan_monthly_price) *
                        priceBreakdown.contract_length_months,
                    )}
                  </div>
                </div>

                {priceBreakdown.addons.map((a) => (
                  <div key={a.addon_id}>
                    <Separator />
                    <div className="flex items-end justify-between py-4">
                      <div>
                        <div className="font-medium">{a.name}</div>
                        <div className="text-sm text-muted-foreground">
                          Qty: {a.quantity}
                        </div>
                      </div>
                      <div className="text-right font-semibold">
                        {formatCurrency(
                          Number(a.line_total) *
                            priceBreakdown.contract_length_months,
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                <Separator />

                <div className="py-4 space-y-2">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold">
                      {formatCurrency(priceBreakdown.contract_total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax</span>
                    <span>{formatCurrency(0)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-lg font-bold pt-1">
                    <span>Total</span>
                    <span>{formatCurrency(priceBreakdown.contract_total)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {selectedPlanId && (
          <div className="flex gap-3">
            <Button
              size="lg"
              className="flex-1"
              disabled={!customerName || !startDate || submitting}
              onClick={submitOrder}
            >
              {submitting ? "Submitting..." : "Place Order"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                resetSession();
                setPriceBreakdown(null);
                setEditingPlanId(null);
                setEditingAddonId(null);
                setEditPriceValue("");
              }}
            >
              Reset
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
