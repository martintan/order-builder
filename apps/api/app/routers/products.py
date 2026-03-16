from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..repositories import ProductRepository
from ..schemas import AddonOut, PlanOut, PriceUpdate, ProductOut

router = APIRouter(prefix="/products", tags=["products"])


def get_product_repo(db: Session = Depends(get_db)) -> ProductRepository:
    return ProductRepository(db)


@router.get("/", response_model=list[ProductOut])
def list_products(repo: ProductRepository = Depends(get_product_repo)):
    return repo.list_all()


@router.get("/{product_id}/plans", response_model=list[PlanOut])
def list_plans(product_id: int, repo: ProductRepository = Depends(get_product_repo)):
    return repo.get_plans(product_id)


@router.get("/{product_id}/addons", response_model=list[AddonOut])
def list_addons(product_id: int, repo: ProductRepository = Depends(get_product_repo)):
    return repo.get_addons(product_id)


@router.patch("/plans/{plan_id}", response_model=PlanOut)
def update_plan_price(
    plan_id: int,
    body: PriceUpdate,
    repo: ProductRepository = Depends(get_product_repo),
):
    plan = repo.get_plan_by_id(plan_id)
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    return repo.update_plan_price(plan, body.monthly_price)


@router.patch("/addons/{addon_id}", response_model=AddonOut)
def update_addon_price(
    addon_id: int,
    body: PriceUpdate,
    repo: ProductRepository = Depends(get_product_repo),
):
    addon = repo.get_addon_by_id(addon_id)
    if not addon:
        raise HTTPException(status_code=404, detail="Addon not found")
    return repo.update_addon_price(addon, body.monthly_price)
