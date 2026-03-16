from decimal import Decimal

from pydantic import BaseModel


class ProductOut(BaseModel):
    id: int
    name: str
    description: str | None = None

    model_config = {"from_attributes": True}


class PlanOut(BaseModel):
    id: int
    product_id: int
    name: str
    monthly_price: Decimal

    model_config = {"from_attributes": True}


class AddonOut(BaseModel):
    id: int
    product_id: int
    name: str
    monthly_price: Decimal

    model_config = {"from_attributes": True}


class PriceUpdate(BaseModel):
    monthly_price: Decimal
