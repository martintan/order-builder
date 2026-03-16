from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, OrderAddon
from ..products.repository import ProductRepository
from .repository import OrderRepository
from .schemas import (
    OrderCreate,
    OrderOut,
    PriceBreakdown,
    PriceCalculationRequest,
)

router = APIRouter(prefix="/orders", tags=["orders"])


def get_product_repo(db: Session = Depends(get_db)) -> ProductRepository:
    return ProductRepository(db)


def get_order_repo(db: Session = Depends(get_db)) -> OrderRepository:
    return OrderRepository(db)


@router.post("/", response_model=OrderOut)
def create_order(
    order_to_create: OrderCreate,
    product_repo: ProductRepository = Depends(get_product_repo),
    order_repo: OrderRepository = Depends(get_order_repo),
):
    plan = product_repo.get_plan_by_id(order_to_create.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    order = Order(
        customer_name=order_to_create.customer_name,
        start_date=order_to_create.start_date,
        contract_length_months=order_to_create.contract_length_months,
        plan_id=order_to_create.plan_id,
    )

    for addon_in in order_to_create.addons:
        addon = product_repo.get_addon_by_id(addon_in.addon_id)
        if not addon:
            raise HTTPException(
                status_code=404, detail=f"Addon {addon_in.addon_id} not found"
            )
        order.order_addons.append(
            OrderAddon(addon_id=addon_in.addon_id, quantity=addon_in.quantity)
        )

    return order_repo.create(order)


@router.get("/", response_model=list[OrderOut])
def list_orders(repo: OrderRepository = Depends(get_order_repo)):
    return repo.list_all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, repo: OrderRepository = Depends(get_order_repo)):
    order = repo.get_by_id(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/calculate-price", response_model=PriceBreakdown)
def calculate_price(
    req: PriceCalculationRequest,
    repo: ProductRepository = Depends(get_product_repo),
):
    plan = repo.get_plan_by_id(req.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    addon_details = []
    addons_monthly = Decimal("0")
    for a in req.addons:
        addon = repo.get_addon_by_id(a.addon_id)
        if not addon:
            raise HTTPException(status_code=404, detail=f"Addon {a.addon_id} not found")
        line_total = addon.monthly_price * a.quantity
        addons_monthly += line_total
        addon_details.append(
            {
                "addon_id": addon.id,
                "name": addon.name,
                "monthly_price": str(addon.monthly_price),
                "quantity": a.quantity,
                "line_total": str(line_total),
            }
        )

    monthly_total = plan.monthly_price + addons_monthly
    contract_total = monthly_total * req.contract_length_months

    return PriceBreakdown(
        plan_name=plan.name,
        plan_monthly_price=plan.monthly_price,
        addons=addon_details,
        monthly_total=monthly_total,
        contract_total=contract_total,
        contract_length_months=req.contract_length_months,
    )
