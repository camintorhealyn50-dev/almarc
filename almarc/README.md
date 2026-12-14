# Almarc Print Shop Management System
Node.js + Express + **MySQL** (mysql2). Connects to your installed MySQL Server; view the data in MySQL Workbench.

## Run
1. Install Node.js LTS (nodejs.org). Make sure your MySQL Server is running (Windows: Win+R > services.msc > MySQL80 > Start).
2. Copy `.env.example` to `.env` and write your MySQL password: DB_PASSWORD=your_password
   (also change DB_USER / DB_PORT / DB_HOST only if yours are not root / 3306 / localhost).
3. In the VS Code terminal, inside this folder:
   npm install
   npm start
   The database `almarc`, all tables and sample data are created automatically on the first run.
4. Open http://localhost:3000
5. Optional: `database/almarc_schema.sql` is the empty table structure (run it in MySQL Workbench, or use it for the paper/ERD).

## Logins (the system forces a password change on first login)
Two roles only. On the login page pick the tab that matches the account.
- admin@almarc.local / admin123   (Administrator: Dashboard, Orders + Products & Services, Inventory + Material Formulas, Production, Print Queue, Payments, Pickup/Delivery, Sales Reports, Users, Activity Log, backups; no Design Approval)
- staff@almarc.local / staff1234  (Staff User: Orders, Design Approval, Inventory with Stock-in/Suppliers/Usage Log, Production, Print Queue, Payments, Pickup/Delivery, Activity Log)
The Administrator can add more Staff User accounts in the Users module. Accounts of older versions (sales, designer, inventory, operator) become Staff User automatically.

## Features
- Modules: Dashboard, Orders, Design Approval (Staff User only), Inventory, Production, Print Queue, Payments, Pickup/Delivery, Sales Reports, Users, Activity Log; CSV export
- **Products & Services** (Orders page): products offered and services, including Ref Magnets with their sizes and prices. Each product has a short code and a price per sq ft or per piece. An order item picks a product/service, size and quantity, and the system computes the quotation automatically (width x height x quantity x price for sq ft products, quantity x price for the others)
- **Tracking code**: every order gets a saved concatenated code such as `ORD-0042-RC-RM-2x3x50` (order id, customer initials, product code, size x quantity). The same code links Orders, Production, Print Queue and Delivery
- Orders keep customers in a Customers table (name, contact, Messenger name, email, organization, address); typing a known customer fills in the saved details. Order status can be "Outsourced to branch"
- Design Approval: version number per order (1, 2, 3...), revision notes, agreed price, approval date and method, uploaded layout file (image preview shown in the list) and uploaded proof of customer approval. An approved layout creates a Queued production job
- Production: states ALL product orders with tracking code, product, size, quantity and stage; scheduled date, Normal/Rush priority; the queue shows Rush jobs first, then the earliest due date; kanban board (drag cards between stages)
- Print Queue: a live view of ongoing orders connected directly to the production board (not a separate list); changing a stage updates the same production record and the linked order/delivery status
- **Inventory**: stock is kept in the unit it is used in (sq ft, ml, pcs) and also shown in purchase units (rolls, bottles). Stock quantity is typed only once (opening balance); after that it changes through **Stock-in** (adds, logged with date, supplier, user; cannot be edited) and production usage (deducts)
- **Suppliers** with lead time (days) are linked to materials; **Material Formulas** say what each product consumes (e.g. Tarpaulin: 1 sq ft of tarpaulin and 0.3 ml of cyan ink per sq ft)
- Stock is deducted automatically **when a production job is marked Done**, using the formulas; every deduction is saved in the Usage Log. Low-stock alert when stock is at or below the reorder level
- Payments are Cash or GCash; GCash needs a reference number; verification status (Pending / Verified)
- Sales Reports (daily or monthly, administrator only) with a clean summary: totals, order counts, sales by product/size, status breakdown, payments received, outstanding balances, print/PDF
- Customer order tracking page (no login): order number + last 4 digits of the contact number
- Notifications bell: low stock, pending designs, overdue orders, unpaid balances, ready for pickup
- Search, status filter, pagination, input validation, clickable stat cards and rows
- Sessions stored in the database (8 hours), login lockout after 5 failed tries, hashed passwords (scrypt), change password; cannot delete yourself or the last active administrator
- Activity Log (Administrator and Staff User; only the Administrator can download backups): logins, failed logins, and every create/update/delete
- Backups: automatic every 12+ hours (backups/ folder) and a Download Backup button
- Design files and approval proofs (PDF, images, AI, PSD up to 10 MB) are saved in /uploads and only opened by logged-in users
- See DEPLOY.md for running it in the shop (LAN) or online (on an online host, keep uploads and backups on a persistent volume)

Data is stored in the MySQL database `almarc` (see it in MySQL Workbench: connect, then Schemas > almarc > Tables). To reset, drop the `almarc` database and delete the uploads folder, then run npm start again.

## Project structure (one file per module)
```
server.js              setup only (security headers, static files, loads the routes)
db.js                  MySQL connection, tables + starting data
config.js  .env.example  MySQL settings (host, user, password, database name)
database/              almarc_schema.sql (empty table structure)
lib/
  common.js            roles/access, logging, auto numbers (shared helpers)
  codes.js             concatenated tracking code helper (ORD-####-REF-PROD-SIZExQTY)
  crud.js              standard list / add / edit / delete routes used by the modules
  stock.js             inventory deduction rule (production job Done + material formulas)
routes/                BACKEND - one file per module
  auth.js              login, logout, change password, login check
  shared.js            dropdown lookups + notification bell
  dashboard.js  orders.js  designs.js  inventory.js  production.js  print_queue.js
  payments.js   delivery.js  reports.js  users.js  logs.js  track.js (public order tracking)
  suppliers.js  products.js (Products & Services + formulas)  stock_in.js  usage.js
public/
  index.html  style.css
  js/
    core.js            helpers + generic table / add-edit form
    auth.js            login, password dialog, sidebar, notifications
    main.js            starts the app (loaded last)
    modules/           FRONTEND - one file per module
      dashboard.js  orders.js  designs.js  inventory.js  production.js  print_queue.js
      payments.js   delivery.js  reports.js  users.js  logs.js
```
To change a module, edit its file in `routes/` (rules, validation) and `public/js/modules/` (columns, labels, screen).

Upgrading an older database: just run npm start. New columns and tables (customers, suppliers, products, product_materials, stock_in, order tracking codes, item sizes, product codes/sizes, production/delivery tracking codes) are added automatically; old orders get one order item, a customer record and a tracking code, all product orders get a production row, and supplier names typed in older versions become suppliers.

## Customer order tracking (free notification alternative)
Customers open `/track.html` (link "Customer? Track your order" on the login page), enter the order number and the last 4 digits of the contact number
saved in the order, and see the status (Received / In Production / Ready / Completed), production stage, pickup/delivery status, due date, total, paid and balance.
No login or SMS needed. Wrong tries are limited (10 per 10 minutes per device). Staff must save the customer's contact number in the order.
