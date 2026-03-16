from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Addon, Plan, Product
from ..schemas import AddonOut, PlanOut, ProductOut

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
