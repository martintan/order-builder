# System Design Document - Order Builder

## 1. Data Modeling

The schema separates **catalog** and **transactional** data.

- **Product to Plans** - one-to-many. A product has multiple plan variants, each with its own monthly price.
- **Product to Addons** - one-to-many. Add-ons are scoped to a product.
- **Order to Plan** - many-to-one. Each order selects exactly one plan.
- **Order to OrderAddons** - one-to-many join table. Stores which add-ons were selected and their quantities. Cascade delete.
- All prices use `NUMERIC(10,2)` with Python `Decimal` to avoid floating-point rounding.

### Complex Pricing

To support volume-based, tiered, usage-based, and one-time pricing, we have two columns in plans/addons:

```
pricing_strategy    ENUM('flat', 'volume', 'tiered', 'usage', 'one_time')
pricing_rules       JSONB
```

The price calculation uses the appropriate pricing strategy. If we add a new pricing strategy we just add the new enum and handler for that strategy.

## 2. Trade-offs & Assumptions

### Key Decisions

- **Monorepo** - maintainable project structure for a full-stack application with reusable packages / libraries. Turborepo also works well with non-TypeScript apps / packages.
- **Next.js** - SSR / SSG options are both available. The app-based folder structure is easy to maintain and upgrade.
- **Domain-driven structure** - generally in the frontend and backend, encouraging domain-driven folder structuring, for maintainability and scalability.
- **Repository pattern with DI** - separation of concerns; avoid doing database operations directly in the controller layer.
- **Session storage persistence** - when using an order flow it's really good that the session is cached or saved so that if you accidentally closed something, you're progress is persisted.

### Omissions

- **React Query** - adds a lot of consistency and structure to API integrations, but `use()` is really good on its own.
- **Auth** - to keep things simple; here a third-party IDP would my preferred approach.
- **Database migrations** - to keep things simple; tables auto-created via `create_all()`.

## 3. Additional Features

- **Authentication / authorization** - third party identity provider like Auth0 or Clerk.
- **AI integration** - no, it seems overkill for a simple order flow. Maybe for information about the actual product, but it makes more sense in a separate page / feature, and out of scope for an order builder.
- Possible integrations with **Zapier or Salesforce** - would be really good for customer success initiatives.
