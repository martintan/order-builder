"use client";

import { Suspense, use, useMemo, useState } from "react";
import { Button } from "@workspace/ui/components/button";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select";
import { useManagementMode } from "@/context/management-context";
import { usePlanContext } from "./plan-context";
import { ErrorBoundary } from "@workspace/ui/components/error-boundary";
import { CostSummary } from "./cost-summary";
import { CostSummarySkeleton } from "./cost-summary-skeleton";
import { AddonSelector } from "./addon-selector";
import { PlanSelector } from "./plan-selector";
import { addMonths, formatDateDisplay } from "@workspace/lib/utils";
import type { Plan, Addon } from "@workspace/lib/types/order";
import { API, type Catalog, fetchPriceBreakdown } from "@/lib/api";

interface OrderBuilderProps {
  catalogPromise: Promise<Catalog>;
}

export function OrderBuilder({ catalogPromise }: OrderBuilderProps) {
  const catalog = use(catalogPromise);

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

  const [plans, setPlans] = useState<Plan[]>(catalog.plans);
  const [addons, setAddons] = useState<Addon[]>(catalog.addons);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const endDate = useMemo(
    () => addMonths(startDate, Number(contractLength)),
    [startDate, contractLength],
  );

  const addonSelectionsKey = JSON.stringify(addonSelections);

  const pricePromise = useMemo(
    () =>
      selectedPlanId
        ? fetchPriceBreakdown(
            Number(selectedPlanId),
            Number(contractLength),
            addonSelections,
          )
        : null,
    [selectedPlanId, contractLength, addonSelectionsKey],
  );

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
    const res = await fetch(`${API}/orders/`, {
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
    if (res.ok) {
      resetSession();
      setSubmitted(true);
    }
  }

  if (submitted) {
    return (
      <Card className="max-w-md mx-auto mt-20">
        <CardContent className="text-center py-10">
          <h2 className="text-2xl font-semibold text-green-600 mb-2">
            Order placed!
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
          <PlanSelector
            plans={plans}
            selectedPlanId={selectedPlanId}
            onSelect={setSelectedPlanId}
            isManage={isManage}
            onPlanPriceUpdated={(updated) =>
              setPlans((prev) =>
                prev.map((p) =>
                  p.id === updated.id
                    ? { ...p, monthly_price: updated.monthly_price }
                    : p,
                ),
              )
            }
          />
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
          <AddonSelector
            addons={addons}
            addonSelections={addonSelections}
            onToggle={toggleAddon}
            onQuantityChange={updateAddonQty}
            isManage={isManage}
            onAddonPriceUpdated={(updated) =>
              setAddons((prev) =>
                prev.map((a) =>
                  a.id === updated.id
                    ? { ...a, monthly_price: updated.monthly_price }
                    : a,
                ),
              )
            }
          />
        )}
      </div>

      <div className="w-full md:w-80 md:shrink-0 md:sticky md:top-8 space-y-4">
        {pricePromise && (
          <ErrorBoundary>
            <Suspense fallback={<CostSummarySkeleton />}>
              <CostSummary pricePromise={pricePromise} />
            </Suspense>
          </ErrorBoundary>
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
            <Button size="lg" variant="outline" onClick={() => resetSession()}>
              Reset
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
