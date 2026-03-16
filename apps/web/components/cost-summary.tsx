"use client";

import { use } from "react";
import { Badge } from "@workspace/ui/components/badge";
import { Card, CardContent } from "@workspace/ui/components/card";
import { Separator } from "@workspace/ui/components/separator";
import { formatCurrency } from "@workspace/lib/utils";
import type { PriceBreakdown } from "@workspace/lib/types/order";

interface CostSummaryProps {
  pricePromise: Promise<PriceBreakdown>;
}

export function CostSummary({ pricePromise }: CostSummaryProps) {
  const priceBreakdown = use(pricePromise);

  return (
    <div>
      <h2 className="text-lg font-medium text-muted-foreground mb-4">
        Cost summary
      </h2>
      <Card>
        <CardContent className="py-0">
          <div className="flex items-end justify-between py-4">
            <div>
              <div className="font-medium">{priceBreakdown.plan_name}</div>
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
  );
}
