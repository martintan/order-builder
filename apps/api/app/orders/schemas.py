from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel

from ..products.schemas import AddonOut, PlanOut


class OrderAddonIn(BaseModel):
    addon_id: int
    quantity: int = 1


class OrderCreate(BaseModel):
    customer_name: str
    start_date: date
    contract_length_months: int
    plan_id: int
    addons: list[OrderAddonIn] = []


class OrderAddonOut(BaseModel):
    id: int
    addon_id: int
    quantity: int
    addon: AddonOut

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    customer_name: str
    start_date: date
    contract_length_months: int
    plan: PlanOut
    order_addons: list[OrderAddonOut] = []
    created_at: datetime

    model_config = {"from_attributes": True}


class PriceCalculationRequest(BaseModel):
    plan_id: int
    contract_length_months: int
    addons: list[OrderAddonIn] = []


class PriceBreakdown(BaseModel):
    plan_name: str
    plan_monthly_price: Decimal
    addons: list[dict]
    monthly_total: Decimal
    contract_total: Decimal
    contract_length_months: int
