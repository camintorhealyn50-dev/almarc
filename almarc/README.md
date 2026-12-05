# Almarc Print Shop Management System
Node.js + Express + **MySQL** (mysql2). Connects to your installed MySQL Server; view the data in MySQL Workbench.

## Run
1. Install Node.js LTS (nodejs.org). Make sure your MySQL Server is running (Windows: Win+R > services.msc > MySQL80 > Start).
2. Copy `.env.example` to `.env` and write your MySQL password: DB_PASSWORD=your_password
   (also change DB_USER / DB_PORT / DB_HOST only if yours are not root / 3307 / localhost).
3. In the VS Code terminal, inside this folder:
   npm install
   npm start
   The database `almarc`, all tables and sample data are created automatically on the first run.
4. Open http://localhost:3000
5. Optional: `database/almarc_schema.sql` is the empty table structure (run it in MySQL Workbench, or use it for the paper/ERD).

## Logins (the system forces a password change on first login)
- admin@almarc.local / admin123      (Administrator: all modules)
- sales@almarc.local / sales123      (Orders, Payments, Delivery)
- design@almarc.local / design123    (Design Approval, Orders)
- stock@almarc.local / stock123      (Inventory)
- production@almarc.local / prod123  (Production, Orders)

## Features
- 9 modules from the Figma design with role-based access
- Dashboard; Sales Reports (daily or monthly, Owner and Sales only) with orders, payments received, outstanding balances, print/PDF; CSV export
- Order numbers and payment references auto-generated
- Orders have customer details (contact, organization, address) and several order items (product, size in feet, quantity, unit price, specifications, material); status can be "Outsourced to branch"
- Only Owner and Sales can add or change orders; Designer and Operator can view them
- Design Approval records revision notes, agreed price, approval date and approval method
- Payments are Cash or GCash; GCash needs a reference number; verification status (Pending / Verified)
- Production jobs have a scheduled date and Rush priority (rush cards show first)
- Inventory keeps stock in the unit it is used in (e.g. sq ft) and shows it in purchase units (e.g. rolls); every deduction is saved in the material_usage table
- Orders, Design Approval, Production, Payments and Delivery are linked by Order No.
- Inventory is deducted automatically when an order goes In Production (item with a size: width x height x quantity; without a size: quantity)
- Production kanban board (drag cards between stages)
- Design file upload (PDF, images, AI, PSD up to 10 MB), saved in /uploads
- Notifications bell: low stock, pending designs, overdue orders, unpaid balances, ready for pickup
- Search, status filter, pagination, input validation
- Sessions stored in the database (8 hours), login lockout after 5 failed tries, change password
- Activity Log (admin): logins, failed logins, and every create/update/delete
- Backups: automatic every 12+ hours (backups/ folder) and a Download Backup button
- Default passwords must be changed at first login
- Uploaded design files are only opened by logged-in users
- Clickable everywhere: stat cards filter the table, table rows open for editing, column headers sort, Order No. opens that order, dashboard/report items jump to their module, logo goes home, avatar menu, Esc / click outside closes dialogs
- See DEPLOY.md for running it in the shop (LAN) or online
- Hashed passwords; cannot delete yourself or the last active administrator

Data is stored in the MySQL database `almarc` (see it in MySQL Workbench: connect, then Schemas > almarc > Tables). To reset, drop the `almarc` database and delete the uploads folder, then run npm start again.

## Project structure (one file per module)
```
server.js              setup only (security headers, static files, loads the routes)
db.js                  MySQL connection, tables + starting data
config.js  .env.example  MySQL settings (host, user, password, database name)
database/              almarc_schema.sql (empty table structure)
lib/
  common.js            roles/access, logging, auto numbers (shared helpers)
  crud.js              standard list / add / edit / delete routes used by the modules
  stock.js             inventory deduction rule (orders + production)
routes/                BACKEND - one file per module
  auth.js              login, logout, change password, login check
  shared.js            dropdown lookups + notification bell
  dashboard.js  orders.js  designs.js  inventory.js  production.js
  payments.js   delivery.js  reports.js  users.js  logs.js
public/
  index.html  style.css
  js/
    core.js            helpers + generic table / add-edit form
    auth.js            login, password dialog, sidebar, notifications
    main.js            starts the app (loaded last)
    modules/           FRONTEND - one file per module
      dashboard.js  orders.js  designs.js  inventory.js  production.js
      payments.js   delivery.js  reports.js  users.js  logs.js
```
To change a module, edit its file in `routes/` (rules, validation) and `public/js/modules/` (columns, labels, screen).

Upgrading an older database: just run npm start. The new columns and the order_items / material_usage tables are added automatically and old orders get one order item each.
