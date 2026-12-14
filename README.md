# StockRoom

Inventory API built with Express, Prisma, and PostgreSQL. CRUD endpoints manage items by SKU; atomic stock adjustments reject negative inventory.

## Run

Requires Node 22+ and an existing PostgreSQL database. Set `DATABASE_URL` to the Prisma PostgreSQL connection URL, then run `npm install`, `npm run db:deploy`, and `npm start`. The API listens on port 3000. `GET /health` checks the database.

## API

Create and list with `/items`; get, update, or delete via `/items/:id`; search using `/items?search=bolts&sku=SKU-1`. Adjust stock using `PATCH /items/:id/adjust` and a JSON body such as `{ "delta": 5 }`. Duplicate SKUs return 409; invalid values return 400; insufficient stock returns 409.
