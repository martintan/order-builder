from sqlalchemy.orm import Session

from ..models import Order


class OrderRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, order: Order) -> Order:
        self.db.add(order)
        self.db.commit()
        self.db.refresh(order)
        return order

    def list_all(self) -> list[Order]:
        return self.db.query(Order).all()

    def get_by_id(self, order_id: int) -> Order | None:
        return self.db.get(Order, order_id)
