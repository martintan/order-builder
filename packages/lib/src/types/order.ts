export interface Product {
  id: number;
  name: string;
  description: string | null;
}

export interface Plan {
  id: number;
  product_id: number;
  name: string;
  monthly_price: string;
}

export interface Addon {
  id: number;
  product_id: number;
  name: string;
  monthly_price: string;
}

export interface AddonSelection {
  addon_id: number;
  quantity: number;
}

export interface PriceBreakdown {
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
