import type {
  Product,
  Plan,
  Addon,
  AddonSelection,
  PriceBreakdown,
} from "@workspace/lib/types/order";

export const API = "/api";

export interface Catalog {
  plans: Plan[];
  addons: Addon[];
}

export function fetchCatalog(): Promise<Catalog> {
  return fetch(`${API}/products/`)
    .then((r) => r.json())
    .then((products: Product[]) => {
      if (products.length === 0) return { plans: [], addons: [] };
      const productId = products[0].id;
      return Promise.all([
        fetch(`${API}/products/${productId}/plans`).then((r) => r.json()),
        fetch(`${API}/products/${productId}/addons`).then((r) => r.json()),
      ]).then(([plans, addons]) => ({ plans, addons }));
    });
}

export function fetchPriceBreakdown(
  planId: number,
  contractLengthMonths: number,
  addons: AddonSelection[],
): Promise<PriceBreakdown> {
  return fetch(`${API}/orders/calculate-price`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      plan_id: planId,
      contract_length_months: contractLengthMonths,
      addons: addons.filter((a) => a.quantity > 0),
    }),
  }).then((res) => res.json());
}

export async function createOrder(params: {
  customer_name: string;
  start_date: string;
  contract_length_months: number;
  plan_id: number;
  addons: AddonSelection[];
}): Promise<Response> {
  return fetch(`${API}/orders/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
}

export async function updatePlanPrice(
  planId: number,
  monthlyPrice: number,
): Promise<Plan> {
  const res = await fetch(`${API}/products/plans/${planId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monthly_price: monthlyPrice }),
  });
  return res.json();
}

export async function updateAddonPrice(
  addonId: number,
  monthlyPrice: number,
): Promise<Addon> {
  const res = await fetch(`${API}/products/addons/${addonId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ monthly_price: monthlyPrice }),
  });
  return res.json();
}
