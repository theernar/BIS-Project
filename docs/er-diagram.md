# ER Diagram — Aza Market

Database: PostgreSQL (Supabase). Source of truth: `supabase/migrations/`.

- **Solid line** — foreign key enforced by the database.
- **Dashed line** — logical link used by the application, without a foreign key.

## 1. Store operations

```mermaid
erDiagram
    customers |o--o{ orders : places
    orders ||--o{ order_items : contains
    products ||--o{ order_items : "sold in"
    products ||--o{ defects : "written off as"
    products ||--o{ stock_movements : "stock changed by"
    procurements ||--o{ stock_movements : produces
    employees ||..o{ orders : sells
    employees ||..o{ defects : reports
    employees ||..o{ procurements : creates
    employees ||..o{ stock_movements : performs
    employees ||..o{ store_openings : opens

    customers {
        int customer_id PK
        varchar company_name
        varchar email
        varchar city
    }
    employees {
        int employee_id PK
        varchar full_name
        varchar position
        varchar email
        varchar seller_code
    }
    products {
        int product_id PK
        varchar name
        varchar category
        numeric price
        numeric cost_price
        int stock_qty
        varchar supplier_name
        text image_url
        text description
        text platform
        text brand
        text[] models
        text sku
        text barcode
    }
    orders {
        int order_id PK
        date order_date
        order_status status
        int customer_id FK
        int employee_id
        payment_method payment_method
        numeric total_amount
        text seller_name
    }
    order_items {
        int order_item_id PK
        int order_id FK
        int product_id FK
        int quantity
        numeric unit_price
    }
    defects {
        int defect_id PK
        int product_id FK
        int quantity
        text reason
        numeric cost_price
        int employee_id
        date reported_date
    }
    procurements {
        int procurement_id PK
        timestamptz created_at
        int employee_id
        jsonb lines
    }
    stock_movements {
        int movement_id PK
        int procurement_id FK
        int line_id
        int product_id FK
        int previous_received
        int received
        int delta
        int stock_before
        int stock_after
        int employee_id
        timestamptz created_at
    }
    store_openings {
        text opening_id PK
        int employee_id
        text full_name
        date date
        text time
        timestamptz opened_at
        text close_time
        timestamptz closed_at
    }
```

## 2. Accounts and notifications

```mermaid
erDiagram
    employees ||--o| employee_accounts : "signs in with"
    store_openings ||--o| cash_push_events : triggers
    cash_push_events ||--o{ cash_push_deliveries : "delivered as"
    push_devices ||--o{ cash_push_deliveries : receives

    employee_accounts {
        int employee_id PK, FK
        uuid auth_user_id UK
        text username UK
        text role
        boolean active
        int session_version
        text phone
        date birth_date
        text gender
        date start_date
        text photo_path
        timestamptz created_at
        timestamptz updated_at
    }
    push_devices {
        text device_token PK
        text seller_id
        text role
        boolean enabled
        timestamptz updated_at
    }
    cash_push_events {
        text opening_id PK, FK
        timestamptz created_at
        text title
        text body
    }
    cash_push_deliveries {
        text opening_id PK, FK
        text device_token PK, FK
        text status
        text error
    }
```

`employee_accounts.auth_user_id` also references `auth.users(id)` (Supabase Auth).

## Tables without relationships

| Table | Purpose |
| --- | --- |
| `expenses` | Store expenses by category and date |
| `login_attempts` | Failed sign-in counter and lock time |
| `push_events` | Log of sent notifications |
| `low_stock_alerts` | Products already reported as low in stock |
| `app_meta` | Internal key-value settings |
