from sqlalchemy.orm import Session

from ..models import Addon, Plan, Product


class ProductRepository:
    def __init__(self, db: Session):
        self.db = db

    def list_all(self) -> list[Product]:
        return self.db.query(Product).all()

    def get_plans(self, product_id: int) -> list[Plan]:
        return self.db.query(Plan).filter(Plan.product_id == product_id).all()

    def get_addons(self, product_id: int) -> list[Addon]:
        return self.db.query(Addon).filter(Addon.product_id == product_id).all()

    def get_plan_by_id(self, plan_id: int) -> Plan | None:
        return self.db.get(Plan, plan_id)

    def get_addon_by_id(self, addon_id: int) -> Addon | None:
        return self.db.get(Addon, addon_id)

    def update_plan_price(self, plan: Plan, monthly_price) -> Plan:
        plan.monthly_price = monthly_price
        self.db.commit()
        self.db.refresh(plan)
        return plan

    def update_addon_price(self, addon: Addon, monthly_price) -> Addon:
        addon.monthly_price = monthly_price
        self.db.commit()
        self.db.refresh(addon)
        return addon
