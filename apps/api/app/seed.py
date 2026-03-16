from decimal import Decimal

from sqlalchemy.orm import Session

from .database import SessionLocal
from .models import Addon, Plan, Product


def seed_data():
    db: Session = SessionLocal()
    try:
        if db.query(Product).count() > 0:
            return

        # Products
        sim = Product(name="SIM", description="Mobile SIM card service")
        internet = Product(name="Internet", description="Home internet service")

        db.add_all([sim, internet])
        db.flush()

        # Plans
        db.add_all(
            [
                Plan(
                    product_id=sim.id,
                    name="Student",
                    monthly_price=Decimal("9.99"),
                ),
                Plan(
                    product_id=sim.id,
                    name="Family",
                    monthly_price=Decimal("24.99"),
                ),
                Plan(
                    product_id=sim.id,
                    name="Business",
                    monthly_price=Decimal("49.99"),
                ),
                Plan(
                    product_id=internet.id,
                    name="Basic",
                    monthly_price=Decimal("29.99"),
                ),
                Plan(
                    product_id=internet.id,
                    name="Premium",
                    monthly_price=Decimal("59.99"),
                ),
            ]
        )

        # Addons
        db.add_all(
            [
                Addon(
                    product_id=sim.id,
                    name="10GB Data Pack",
                    monthly_price=Decimal("4.99"),
                ),
                Addon(
                    product_id=sim.id,
                    name="International Calls",
                    monthly_price=Decimal("7.99"),
                ),
                Addon(
                    product_id=sim.id,
                    name="Insurance",
                    monthly_price=Decimal("2.99"),
                ),
                Addon(
                    product_id=internet.id,
                    name="Static IP",
                    monthly_price=Decimal("5.99"),
                ),
                Addon(
                    product_id=internet.id,
                    name="Wi-Fi Extender",
                    monthly_price=Decimal("3.99"),
                ),
            ]
        )

        db.commit()
    finally:
        db.close()
