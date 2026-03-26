# 🏠 Tenant Backend — Rent & Expenses

Uses the **SHARED `pg_management` database** — same one as admin.
No pre-filled data. Everything comes from what admin/tenant actually does.

---

## ⚙️ Setup

### 1. Run admin's schema first
Make sure your teammate already ran her schema and the `pg_management` DB exists.

### 2. Run addon tables (expenses + splits)
```bash
mysql -u root -p pg_management < addon_schema.sql
```
This adds only the `expenses` and `expense_splits` tables — doesn't touch admin's tables.

### 3. Edit .env
```
DB_PASSWORD=your_mysql_password
JWT_SECRET=pg_management_shared_secret_2026   ← tell teammates to use same secret
```

### 4. Install & run
```bash
npm install
npm run dev
```

---

## 🔄 How Data Flows (no hardcoded data!)

```
Admin creates tenant in DB
    ↓
Admin assigns tenant to room
    ↓
Admin creates payment record (status: pending)
    ↓
Tenant logs in → gets JWT token
    ↓
Tenant sees their pending rent
    ↓
Tenant pays → status updates to 'paid' in DB
    ↓
Tenant creates expense → auto-splits among roommates
    ↓
Each roommate pays their share → tracked individually
```

---

## 🧪 Testing with Postman — Step by Step

### STEP 1 — Login
```
POST http://localhost:5000/api/auth/login

Body (JSON):
{
  "email": "aisha@example.com",
  "password": "password123"
}
```
→ Copy the `token` from response. Use it in all other requests as:
`Authorization: Bearer <your_token>`

---

### STEP 2 — View current rent
```
GET http://localhost:5000/api/rent/current
Authorization: Bearer <token>
```
→ Shows the rent admin created for this month

---

### STEP 3 — Pay rent
```
POST http://localhost:5000/api/rent/pay
Authorization: Bearer <token>

Body:
{
  "payment_id": 1,
  "payment_method": "upi",
  "transaction_id": "UPI123456"
}
```
→ Status changes from "pending" to "paid" in DB. Receipt number generated.

---

### STEP 4 — View payment history
```
GET http://localhost:5000/api/rent/history
Authorization: Bearer <token>
```
→ All months shown with actual data from DB

---

### STEP 5 — Get receipt
```
GET http://localhost:5000/api/rent/receipt/1
Authorization: Bearer <token>
```
→ Full receipt with name, room, PG name, amount, date

---

### STEP 6 — Create shared expense
```
POST http://localhost:5000/api/expenses
Authorization: Bearer <token>

Body:
{
  "title": "Electricity",
  "total_amount": 1200,
  "expense_date": "2026-03-01"
}
```
→ Auto-splits ₹400 each if 3 people in room. Creates rows for all roommates.

---

### STEP 7 — View expenses with roommate status
```
GET http://localhost:5000/api/expenses
Authorization: Bearer <token>
```
→ Shows each expense + who paid and who hasn't

---

### STEP 8 — Pay my share
```
POST http://localhost:5000/api/expenses/pay/1
Authorization: Bearer <token>
```
→ Your split marked as paid. If all roommates paid → expense marked "settled"

---

## 🔒 Security

- JWT token contains your `tenant_id`
- Every query has `WHERE tenant_id = ?` — you can ONLY see your own data
- If you try another tenant's payment_id → 404 error
- Token expires in 7 days

## 🤝 Coordinate with Teammates

Tell them:
1. Use **same `JWT_SECRET`** in all backends so login token works everywhere
2. Admin must **create payment records** for each tenant each month
3. Admin must **assign tenants to rooms** for expense splitting to work
