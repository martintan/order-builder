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
import { RadioGroup, RadioGroupItem } from "@workspace/ui/components/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { Separator } from "@workspace/ui/components/separator";
import { useManagementMode } from "./ManagementContext";

const API = "/api";

// --- Types ---

interface Product {
  id: number;
  name: string;
  description: string | null;
}

interface Plan {
  id: number;
  product_id: number;
  name: string;
  monthly_price: string;
}

interface Addon {
  id: number;
  product_id: number;
  name: string;
  monthly_price: string;
}

interface AddonSelection {
  addon_id: number;
  quantity: number;
}

interface PriceBreakdown {
  plan_name: string;
  plan_monthly_price: string;
  addons: {
    addon_id: number;
    name: string;
    monthly_price: string;
    quantity: number;
    line_total: string;
  }[];
  monthly_total: string;
  contract_total: string;
  contract_length_months: number;
}

// --- Helpers ---

function formatCurrency(value: string | number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

function addMonths(dateStr: string, months: number): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  d.setMonth(d.getMonth() + months);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  return `${m}/${d}/${y}`;
}

// --- Component ---

export function OrderBuilder() {
  const mode = useManagementMode();
  const isManage = mode === "manage";
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [editingAddonId, setEditingAddonId] = useState<number | null>(null);
  const [editPriceValue, setEditPriceValue] = useState("");

  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>("");
  const [addons, setAddons] = useState<Addon[]>([]);
  const [addonSelections, setAddonSelections] = useState<AddonSelection[]>([]);

  // Deal structure
  const [customerName, setCustomerName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [contractLength, setContractLength] = useState("12");
  const [billingFrequency, setBillingFrequency] = useState("annually");
  const [pricingDisplay, setPricingDisplay] = useState("monthly");
  const [currency] = useState("USD ($)");
  const [paymentTerms, setPaymentTerms] = useState("due-on-receipt");
  const [firstChargeDate, setFirstChargeDate] = useState("contract-start");

  const [priceBreakdown, setPriceBreakdown] = useState<PriceBreakdown | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const endDate = useMemo(
    () => addMonths(startDate, Number(contractLength)),
    [startDate, contractLength]
  );

  // Fetch first product's plans + addons on mount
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

  // Recalculate price when inputs change
  const calculatePrice = useCallback(async () => {
    if (!selectedPlanId) {
      setPriceBreakdown(null);
      return;
    }
    const res = await fetch(`${API}/orders/calculate-price`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: Number(selectedPlanId),
        contract_length_months: Number(contractLength),
        addons: addonSelections.filter((a) => a.quantity > 0),
      }),
    });
    setPriceBreakdown(await res.json());
  }, [selectedPlanId, contractLength, addonSelections]);

  useEffect(() => {
    calculatePrice();
  }, [calculatePrice]);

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
          : a
      )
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
        prev.map((p) => (p.id === planId ? { ...p, monthly_price: updated.monthly_price } : p))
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
        prev.map((a) => (a.id === addonId ? { ...a, monthly_price: updated.monthly_price } : a))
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
          <Button onClick={() => window.location.reload()}>New Order</Button>
        </CardContent>
      </Card>
    );
  }

  const selectedPlan = plans.find((p) => p.id === Number(selectedPlanId));

  return (
    <div className="space-y-8">
      {/* Customer Name */}
      <div>
        <Label htmlFor="customer-name" className="text-base font-medium mb-2 block">
          Customer name
        </Label>
        <Input
          id="customer-name"
          placeholder="Enter customer name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* ---- Plan Selection (Wireframe 1) ---- */}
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
            {[...plans].sort((a, b) => Number(a.monthly_price) - Number(b.monthly_price)).map((plan) => (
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
                  <RadioGroupItem value={String(plan.id)} id={`plan-${plan.id}`} />
                  <span className="font-medium">{plan.name}</span>
                </div>
                <div className="text-2xl font-bold">
                  {editingPlanId === plan.id ? (
                    <>
                      $<input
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

      {/* ---- Deal Structure (Wireframe 2) ---- */}
      {selectedPlanId && (
        <div>
          <h2 className="text-lg font-medium text-muted-foreground mb-4">
            Deal structure
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            {/* Start date */}
            <div className="space-y-1.5">
              <Label htmlFor="start-date">Start date</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            {/* Contract period */}
            <div className="space-y-1.5">
              <Label>Contract period</Label>
              <Select value={contractLength} onValueChange={setContractLength}>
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

            {/* End date (computed) */}
            <div className="space-y-1.5">
              <Label>End date</Label>
              <Input
                value={endDate ? formatDateDisplay(endDate) : ""}
                disabled
                className="bg-muted"
              />
            </div>

            {/* Billing frequency */}
            <div className="space-y-1.5">
              <Label>Billing frequency</Label>
              <Select value={billingFrequency} onValueChange={setBillingFrequency}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="annually">Annually</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Pricing display */}
            <div className="space-y-1.5">
              <Label>Pricing display</Label>
              <Select value={pricingDisplay} onValueChange={setPricingDisplay}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly breakdown</SelectItem>
                  <SelectItem value="annual">Annual breakdown</SelectItem>
                  <SelectItem value="total">Total</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Currency (read-only) */}
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Input value={currency} disabled className="bg-muted" />
            </div>

            {/* Payment terms */}
            <div className="space-y-1.5">
              <Label>Payment terms</Label>
              <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="due-on-receipt">Due on Receipt</SelectItem>
                  <SelectItem value="net-15">Net 15</SelectItem>
                  <SelectItem value="net-30">Net 30</SelectItem>
                  <SelectItem value="net-60">Net 60</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* First charge/invoice date */}
            <div className="space-y-1.5">
              <Label>First charge/invoice date</Label>
              <Select value={firstChargeDate} onValueChange={setFirstChargeDate}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contract-start">Contract start date</SelectItem>
                  <SelectItem value="custom">Custom date</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* ---- Add-ons (Wireframe 3) ---- */}
      {selectedPlanId && addons.length > 0 && (
        <div>
          <h2 className="text-lg font-medium text-muted-foreground mb-4">Add-ons</h2>
          <div className="space-y-3">
            {addons.map((addon) => {
              const sel = addonSelections.find((a) => a.addon_id === addon.id);
              const isSelected = !!sel;

              return (
                <div
                  key={addon.id}
                  className={`flex items-center gap-6 rounded-lg border p-5 transition-colors ${
                    isSelected ? "border-primary/50 bg-primary/5" : "border-border"
                  }`}
                >
                  {/* Checkbox + Info */}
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

                  {/* Price */}
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold">
                      {editingAddonId === addon.id ? (
                        <>
                          $<input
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
                    <div className="text-xs text-muted-foreground">per unit / month</div>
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

                  {/* Quantity */}
                  {isSelected && (
                    <div className="shrink-0 text-center">
                      <div className="text-xs text-muted-foreground mb-1.5">Qty</div>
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

      {/* ---- Cost Summary (Wireframe 4) ---- */}
      {priceBreakdown && (
        <div>
          <h2 className="text-lg font-medium text-muted-foreground mb-4">
            Cost summary
          </h2>
          <Card>
            <CardContent className="py-0">
              {/* Plan line item */}
              <div className="flex items-center justify-between py-4">
                <div>
                  <div className="font-medium">{priceBreakdown.plan_name}</div>
                  <Badge variant="secondary" className="mt-1 text-xs">
                    Plan
                  </Badge>
                </div>
                <div className="text-right font-semibold">
                  {formatCurrency(
                    Number(priceBreakdown.plan_monthly_price) *
                      priceBreakdown.contract_length_months
                  )}
                </div>
              </div>

              {/* Addon line items */}
              {priceBreakdown.addons.map((a) => (
                <div key={a.addon_id}>
                  <Separator />
                  <div className="flex items-center justify-between py-4">
                    <div>
                      <div className="font-medium">{a.name}</div>
                      <div className="text-sm text-muted-foreground">
                        Qty: {a.quantity}
                      </div>
                    </div>
                    <div className="text-right font-semibold">
                      {formatCurrency(
                        Number(a.line_total) * priceBreakdown.contract_length_months
                      )}
                    </div>
                  </div>
                </div>
              ))}

              <Separator />

              {/* Subtotal / Tax / Total */}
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

      {/* Submit */}
      {selectedPlanId && (
        <div className="flex gap-3 pt-2">
          <Button
            size="lg"
            disabled={!customerName || !startDate || submitting}
            onClick={submitOrder}
          >
            {submitting ? "Submitting..." : "Place Order"}
          </Button>
        </div>
      )}
    </div>
  );
}
