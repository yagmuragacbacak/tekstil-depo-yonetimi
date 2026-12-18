# Textile Warehouse Management System (Tekstil Depo Yönetim Sistemi)

Full-stack textile warehouse and inventory management system built with **Node.js**, **Express**, **TypeScript**, **Prisma ORM**, **SQLite**, **Vue 3 (Composition API)**, and **Tailwind CSS**, featuring **13 OpenAPI 3.0 (Swagger UI) documented REST endpoints**.

---

## Tech Stack

- **Backend:** Node.js, Express.js 5, TypeScript
- **Database & ORM:** SQLite, Prisma ORM (`User`, `Product`, `Stock` with cascading 1-to-many relations)
- **Frontend:** Vue 3 (Composition API), Tailwind CSS, FontAwesome
- **API Documentation:** OpenAPI 3.0 via `swagger-jsdoc` & `swagger-ui-express`

---

## Key Features

- **Product & SKU Inventory Management:** Full CRUD for textile product models (`model_kodu`, `isim`, `kumas_turu`) and size/location-based stock records (`beden`, `adet`, `lokasyon`, `parti_no`) with automatic upsert logic per product/size pair.
- **Automated Low-Stock Alerting:** Dedicated `/api/stok/kritik` endpoint and UI view flagging all SKUs at or below the critical stock threshold (`<= 10` units).
- **Role-Based Views (UI):** Separate `Admin` (`yonetici`) and `Staff` (`calisan`) view modes controlling create/delete actions in the Vue 3 SPA.
- **Instant Model-Code Lookup:** Search by unique `model_kodu` to inspect a product's complete size and shelf distribution.
- **Interactive OpenAPI 3.0 Docs:** All 13 endpoints documented and testable directly at `/docs`.

---

## REST API Endpoints (13 Endpoints)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/test` | Server health check |
| `POST` | `/api/login` | Demo user login / auto-register by role |
| `GET` | `/api/urunler` | List all textile product models |
| `POST` | `/api/urunler` | Create a new product model |
| `PUT` | `/api/urunler/:id` | Update product details |
| `DELETE` | `/api/urunler/:id` | Delete a product and cascade-delete linked stocks |
| `GET` | `/api/urunler/ara/:kodu` | Look up a product and its stocks by `model_kodu` |
| `GET` | `/api/urunler/:id/stoklar` | Retrieve product details with all size stocks |
| `GET` | `/api/stok` | List all stock entries joined with product metadata |
| `POST` | `/api/stok` | Add a new stock record or increment existing product+size SKU |
| `PUT` | `/api/stok/:id` | Update stock quantity by ID |
| `DELETE` | `/api/stok/:id` | Delete a stock record |
| `GET` | `/api/stok/kritik` | List critical stock items (`adet <= 10`) |

---

## Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/yagmuragacbacak/tekstil-depo-yonetimi.git
cd tekstil-depo-yonetimi

# 2. Configure local SQLite environment
cp .env.example .env

# 3. Install dependencies
npm install

# 4. Sync Prisma schema & generate client
npx prisma db push
npx prisma generate

# 5. Start the server
npx tsx index.ts
```

- **Web UI:** `http://localhost:3000`
- **Swagger UI (OpenAPI 3.0):** `http://localhost:3000/docs`

> **Prototype Note:** Authentication (`/api/login`) is implemented as a lightweight internship prototype for role-based UI demonstration (without bcrypt hashing or JWT middleware) and is intended for local/demo usage.
