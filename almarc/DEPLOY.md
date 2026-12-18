# Deployment guide - Almarc Print Shop Management System

## Option A (recommended): run inside the shop on one computer
No internet or monthly fee needed. Staff open the system from any computer or phone on the same Wi-Fi/LAN.

1. Pick a computer that stays on during shop hours. Install Node.js LTS (v18 or newer) and MySQL Server (the MySQL service starts automatically with Windows).
2. Copy the `almarc` folder to it (e.g. C:\almarc). Open a terminal inside it:
       npm install
       npm start
   Before that, copy `.env.example` to `.env` and write your MySQL password (DB_PASSWORD). The database `almarc` and its tables are created automatically.
   The terminal prints the address for other computers, e.g. http://192.168.1.10:3000
3. Allow the port in Windows Firewall (run Command Prompt as Administrator once):
       netsh advfirewall firewall add rule name="Almarc" dir=in action=allow protocol=TCP localport=3000
4. On other computers/phones, open that address in the browser.
5. In your router, reserve a fixed IP for this computer so the address never changes.
6. Auto-start: press Win+R, type shell:startup, and put a shortcut to `start.bat` there.
   (Or use pm2: npm i -g pm2, then pm2 start server.js --name almarc, then pm2 save.)

## Option B: online hosting (Render, Railway, VPS, etc.)
- You need a MySQL database from the host (managed MySQL). Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME as environment variables.
- Design uploads (uploads/) and backups/ are files, so the host needs a persistent disk for those.
- Use Node 18+ and start command `npm start`. Set the environment variable TRUST_PROXY=1 behind the host's proxy.
- Always use the host's HTTPS address. Do not expose the system over plain http on the internet.

## First login checklist
- Log in as admin@almarc.local / admin1234 (staff@almarc.local / staff123). The system forces a password change for every account still using a default password.
- In User Management, add the real staff accounts and set Inactive or delete the sample ones.
- Delete the sample orders/records you do not need before real use.

## Backups
- The system makes an automatic .sql backup into `backups/` at start and every 12+ hours (keeps the last 14).
- Admin > Activity Log > Download Backup saves a copy of the database to your computer.
- Backups are .sql files. Also copy the newest backup and the `uploads` folder to a flash drive or cloud drive weekly (or export from MySQL Workbench: Server > Data Export).
- Restore: MySQL Workbench > File > Open SQL Script > choose the backup .sql file > run it (it drops and recreates the tables), then restart the server.

## Security notes
- Passwords are hashed; sessions expire after 8 hours; 5 failed logins lock that email/IP for 10 minutes.
- Uploaded design files need a valid login to open.
- Keep Windows and Node.js updated, and do not share the admin password.
