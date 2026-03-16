from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Addon, Plan, Product
from ..schemas import AddonOut, PlanOut, PriceUpdate, ProductOut

router = APIRouter(prefix="/products", tags=["products"])


@router.get("/", response_model=list[ProductOut])
def list_products(db: Session = Depends(get_db)):
    return db.query(Product).all()


@router.get("/{product_id}/plans", response_model=list[PlanOut])
def list_plans(product_id: int, db: Session = Depends(get_db)):
    return db.query(Plan).filter(Plan.product_id == product_id).all()


@router.get("/{product_id}/addons", response_model=list[AddonOut])
def list_addons(product_id: int, db: Session = Depends(get_db)):
    return db.query(Addon).filter(Addon.product_id == product_id).all()


@router.patch("/plans/{plan_id}", response_model=PlanOut)
def update_plan_price(plan_id: int, body: PriceUpdate, db: Session = Depends(get_db)):
    plan = db.query(Plan).filter(Plan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    plan.monthly_price = body.monthly_price
    db.commit()
    db.refresh(plan)
    return plan


@router.patch("/addons/{addon_id}", response_model=AddonOut)
def update_addon_price(addon_id: int, body: PriceUpdate, db: Session = Depends(get_db)):
    addon = db.query(Addon).filter(Addon.id == addon_id).first()
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")
    addon.monthly_price = body.monthly_price
    db.commit()
    db.refresh(addon)
    return addon
