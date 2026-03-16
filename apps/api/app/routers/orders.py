from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Addon, Order, OrderAddon, Plan
from ..schemas import (
    OrderCreate,
    OrderOut,
    PriceBreakdown,
    PriceCalculationRequest,
)

router = APIRouter(prefix="/orders", tags=["orders"])


@router.post("/", response_model=OrderOut)
def create_order(order_to_create: OrderCreate, db: Session = Depends(get_db)):
    plan = db.get(Plan, order_to_create.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    order = Order(
        customer_name=order_to_create.customer_name,
        start_date=order_to_create.start_date,
        contract_length_months=order_to_create.contract_length_months,
        plan_id=order_to_create.plan_id,
    )

    for addon_in in order_to_create.addons:
        addon = db.get(Addon, addon_in.addon_id)
        if not addon:
            raise HTTPException(
                status_code=404, detail=f"Addon {addon_in.addon_id} not found"
            )
        order.order_addons.append(
            OrderAddon(addon_id=addon_in.addon_id, quantity=addon_in.quantity)
        )

    db.add(order)
    db.commit()
    db.refresh(order)

    return order


@router.get("/", response_model=list[OrderOut])
def list_orders(db: Session = Depends(get_db)):
    return db.query(Order).all()


@router.get("/{order_id}", response_model=OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db)):
    order = db.get(Order, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order


@router.post("/calculate-price", response_model=PriceBreakdown)
def calculate_price(req: PriceCalculationRequest, db: Session = Depends(get_db)):
    plan = db.get(Plan, req.plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    addon_details = []
    addons_monthly = Decimal("0")
    for a in req.addons:
        addon = db.get(Addon, a.addon_id)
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
