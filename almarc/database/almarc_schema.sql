-- Almarc Print Shop: empty table structure (MySQL)
-- Run it in MySQL Workbench, or just run npm start: the app creates all of this by itself.

CREATE DATABASE IF NOT EXISTS `almarc` CHARACTER SET utf8mb4;
USE `almarc`;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120), email VARCHAR(190) NOT NULL UNIQUE, role VARCHAR(20),
  status VARCHAR(20) DEFAULT 'Active', last_active VARCHAR(20), salt VARCHAR(32), password VARCHAR(128), must_change TINYINT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(30), customer VARCHAR(150), product VARCHAR(150), qty INT, amount DOUBLE,
  order_date VARCHAR(20), due_date VARCHAR(20), status VARCHAR(30) DEFAULT 'Pending',
  material_id INT NULL, material_qty DOUBLE NULL, deducted TINYINT DEFAULT 0,
  contact VARCHAR(60), organization VARCHAR(150), address VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY, order_id INT, product VARCHAR(150), width_ft DOUBLE, height_ft DOUBLE, qty INT,
  specs VARCHAR(255), unit_price DOUBLE, line_total DOUBLE, material_id INT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS designs (
  id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), customer VARCHAR(150), file VARCHAR(255), product VARCHAR(150),
  submitted VARCHAR(20), status VARCHAR(30) DEFAULT 'For Review', file_url VARCHAR(255),
  revision_notes VARCHAR(500), agreed_price DOUBLE, approval_date VARCHAR(20), approval_method VARCHAR(30)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS materials (
  id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), sku VARCHAR(50), category VARCHAR(80), on_hand DOUBLE,
  unit VARCHAR(30), reorder_level DOUBLE, supplier VARCHAR(150), cost DOUBLE,
  purchase_unit VARCHAR(30), units_per_purchase DOUBLE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS material_usage (
  id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), material_id INT, qty_used DOUBLE, date_used VARCHAR(20)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS production (
  id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), description VARCHAR(255), stage VARCHAR(30) DEFAULT 'Queued', assigned_to VARCHAR(100),
  scheduled_date VARCHAR(20), priority VARCHAR(10) DEFAULT 'Normal'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(30), order_code VARCHAR(30), customer VARCHAR(150), total DOUBLE, paid DOUBLE,
  method VARCHAR(30), pay_date VARCHAR(20),
  reference_no VARCHAR(60), verification_status VARCHAR(20) DEFAULT 'Pending'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), recipient VARCHAR(150), `type` VARCHAR(20), `schedule` VARCHAR(20),
  contact VARCHAR(50), address VARCHAR(255), status VARCHAR(30) DEFAULT 'Scheduled'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS logs (
  id INT AUTO_INCREMENT PRIMARY KEY, `at` VARCHAR(20), `user` VARCHAR(120), action VARCHAR(60), module VARCHAR(40), detail VARCHAR(255)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(64) PRIMARY KEY, user_id INT, created BIGINT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

