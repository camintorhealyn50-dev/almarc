# Version 9 - teacher's 14 suggestions

| # | Suggestion | Where / how |
|---|-----------|-------------|
| 1 | Payment action from table | Payments: **Receive Payment** and **Verify** buttons on each row |
| 2 | Proper RBAC | Users > **Roles & Permissions**: View / Create / Edit / Delete per module for Staff; checked on the server for every request, buttons hidden in the screens |
| 3 | Login: no admin selection | One sign-in page; the account decides the role |
| 4 | Validation | Messages under each field (required, phone, email, numbers, dates, GCash ref, stock) and checked again by the server |
| 5 | No alerts | Toast messages and dialog windows only |
| 6 | Modal for order items | Order form has an items table; **+ Add item** / **Edit** open a window |
| 7 | Rearrange forms | Forms are grouped in sections (Customer / Items / Schedule, Order / Payment / Verification, ...) |
| 8 | Orders: search | Search box above the table (also tracking code, customer, product) |
| 9 | Production: live | Production, Print Queue and Dashboard refresh every 4 seconds (● Live) |
| 10 | Quotation flow | New order = **Quotation** (printable) -> **Confirm** -> Pending -> For Approval -> In Production -> Ready -> Completed |
| 11 | Inventory deductions | Materials deducted once when a job reaches **Printing**, from the product's material formula; blocked if stock is not enough; returned if the job goes back or the order is cancelled; shown in Usage Log |
| 12 | Cancellation | **Cancel** button with required reason; stops production/delivery, returns stock, marks payments **Refund Due** |
| 13 | Backup / restore | Activity Log: **Download Backup** and **Restore Backup** (safety copy first, automatic rollback if it fails) |
| 14 | CRUD on dropdowns | Users > **Dropdown Lists**: add / rename / delete (a choice in use cannot be deleted) |

Test accounts: admin@almarc.local / admin1234, staff@almarc.local / staff123.
Old accounts that still use admin123 / staff1234 are changed to these automatically on the next start.
