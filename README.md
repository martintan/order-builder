# Order Builder

A full-stack application for an order builder. The user can select a plan, contract duration, add-ons, and then we display a price breakdown.

Turborepo monorepo with a FastAPI backend and Next.js frontend.

## Quick Start

```bash
# local postgres instance
docker-compose up -d

# install dependencies
pnpm install
cd apps/api && uv sync && cd ../..

# run everything
pnpm dev
```

- **Frontend** - http://localhost:3000
- **API** - http://localhost:8000
- **Swagger docs** - http://localhost:8000/docs

## Tech Stack

| Layer    | Technology                                     |
| -------- | ---------------------------------------------- |
| Monorepo | Turborepo + pnpm workspaces                    |
| Frontend | Next.js, React                                 |
| UI       | Tailwind + shadcn/ui (Radix primitives)        |
| Backend  | FastAPI, Pydantic                              |
| ORM      | SQLAlchemy                                     |
| Database | PostgreSQL                                     |
| Python   | uv                                             |

## Project Structure

The backend is organized by **domain**. Frontend is kept simpler as it's currently just a single page web application.

```
apps/
├── api/                        # FastAPI backend
│   └── app/
│       ├── main.py             # App entry, CORS, lifespan
│       ├── database.py         # Engine, session factory, get_db
│       ├── models.py           # SQLAlchemy ORM models
│       ├── seed.py             # Sample data seeder
│       ├── products/           # Product domain
│       │   ├── router.py       # /products endpoints
│       │   ├── repository.py   # DB queries for products, plans, addons
│       │   └── schemas.py      # Pydantic models
│       └── orders/             # Order domain
│           ├── router.py       # /orders endpoints
│           ├── repository.py   # DB queries for orders
│           └── schemas.py      # Pydantic models
├── web/                        # Next.js frontend
│   ├── app/                    # App Router pages
│   └── components/             # Order builder UI components
└── packages/
    └── ui/                     # Shared shadcn/ui component library
```

## Database Schema

```
products                        orders
├── id (PK)                     ├── id (PK)
├── name                        ├── customer_name
└── description                 ├── start_date
                                ├── contract_length_months
plans                           ├── plan_id (FK → plans)
├── id (PK)                     └── created_at
├── product_id (FK → products)
├── name                        order_addons
└── monthly_price               ├── id (PK)
                                ├── order_id (FK → orders)
addons                          ├── addon_id (FK → addons)
├── id (PK)                     └── quantity
├── product_id (FK → products)
├── name
└── monthly_price
```

Note: We use `NUMERIC(10,2)` for accurate price values.
