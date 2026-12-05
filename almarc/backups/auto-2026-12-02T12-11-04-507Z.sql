-- Almarc Print Shop backup 2026-12-02T12:11:04.508Z
SET NAMES utf8mb4;

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120), email VARCHAR(190) NOT NULL UNIQUE, role VARCHAR(20),
    status VARCHAR(20) DEFAULT 'Active', last_active VARCHAR(20), salt VARCHAR(32), password VARCHAR(128), must_change TINYINT DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (1,'Andrea M.','admin@almarc.local','admin','Active','2026-12-01 21:20','9744fd4ac619399c','396b980a76868413368844ea8b6fdfe3cf8a88e3e21fc0a091a41e2d7b10eeef',0);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (2,'Mark D.','sales@almarc.local','user','Active','2026-12-01 21:17','e6f88f51d5b5f9a9','d40094b6e26e2299d824e3726d81263ea8be4aa816ad9d63ed48fbeac05410eb',0);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (3,'Leah R.','design@almarc.local','user','Active',NULL,'3e7b95cefe15db1f','49ae8a9cb4bf32b17c0f20c60bfbfb03acfd473b52e09cdafd12c1f6cfdc2ef3',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (4,'Carlo P.','stock@almarc.local','user','Active',NULL,'06a29cdd1f29daaa','86eec1742a6b4f14fe97ebe2e55e3c92dccc6008ae923f3086ac2ad2ea8dc284',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (5,'Ramon S.','production@almarc.local','user','Active',NULL,'a3ed89798d7fe329','40863f8d97aa3347a68dd548da593949a5f1f63ccf0e5ac892be3ed86656b9e6',1);

DROP TABLE IF EXISTS `orders`;
CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(30), customer VARCHAR(150), product VARCHAR(150), qty INT, amount DOUBLE,
    order_date VARCHAR(20), due_date VARCHAR(20), status VARCHAR(30) DEFAULT 'Pending',
    material_id INT NULL, material_qty DOUBLE NULL, deducted TINYINT DEFAULT 0,
    contact VARCHAR(60), organization VARCHAR(150), address VARCHAR(255)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (1,'AL-0248','Padada National HS','Tarpaulin 4x8 ft',1,2800,'2026-11-12','2026-11-14','In Production',NULL,NULL,0,NULL,NULL,NULL);
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (2,'AL-0247','Municipality of Padada','Event backdrop',1,4500,'2026-11-12','2026-11-14','For Approval',NULL,NULL,0,NULL,NULL,NULL);
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (3,'AL-0246','Maria L. Santos','Customized mugs',24,3600,'2026-11-11','2026-11-15','Pending',NULL,NULL,0,NULL,NULL,NULL);
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (4,'AL-0245','Padada Youth Org.','Ref magnets',50,1750,'2026-11-10','2026-11-16','Completed',NULL,NULL,0,NULL,NULL,NULL);

DROP TABLE IF EXISTS `order_items`;
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT, product VARCHAR(150), width_ft DOUBLE, height_ft DOUBLE, qty INT,
    specs VARCHAR(255), unit_price DOUBLE, line_total DOUBLE, material_id INT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (1,1,'Tarpaulin 4x8 ft',NULL,NULL,1,NULL,2800,2800,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (2,2,'Event backdrop',NULL,NULL,1,NULL,4500,4500,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (3,3,'Customized mugs',NULL,NULL,24,NULL,150,3600,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (4,4,'Ref magnets',NULL,NULL,50,NULL,35,1750,NULL);

DROP TABLE IF EXISTS `designs`;
CREATE TABLE IF NOT EXISTS designs (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), customer VARCHAR(150), file VARCHAR(255), product VARCHAR(150),
    submitted VARCHAR(20), status VARCHAR(30) DEFAULT 'For Review', file_url VARCHAR(255),
    revision_notes VARCHAR(500), agreed_price DOUBLE, approval_date VARCHAR(20), approval_method VARCHAR(30)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `designs` (`id`,`order_code`,`customer`,`file`,`product`,`submitted`,`status`,`file_url`,`revision_notes`,`agreed_price`,`approval_date`,`approval_method`) VALUES (1,'AL-0247','Municipality of Padada','Foundation-Day-v2.pdf','Tarpaulin','2026-11-13','For Review',NULL,NULL,NULL,NULL,NULL);

DROP TABLE IF EXISTS `materials`;
CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), sku VARCHAR(50), category VARCHAR(80), on_hand DOUBLE,
    unit VARCHAR(30), reorder_level DOUBLE, supplier VARCHAR(150), cost DOUBLE,
    purchase_unit VARCHAR(30), units_per_purchase DOUBLE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (1,'Tarpaulin 13oz','MAT-001','Printing Media',600,'sq ft',200,'Touchart',9,'roll',500);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (2,'Ink - Cyan','INK-CY','Ink & Toner',2,'bottles',5,'Touchart',350,'bottle',1);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (3,'PVC ID Cards','PVC-01','ID Supplies',35,'pcs',50,'Local Supplier',8,'pack',100);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (4,'Mug Blanks','MUG-01','Sublimation',64,'pcs',30,'Local Supplier',55,'box',12);

DROP TABLE IF EXISTS `material_usage`;
CREATE TABLE IF NOT EXISTS material_usage (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), material_id INT, qty_used DOUBLE, date_used VARCHAR(20)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP TABLE IF EXISTS `production`;
CREATE TABLE IF NOT EXISTS production (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), description VARCHAR(255), stage VARCHAR(30) DEFAULT 'Queued', assigned_to VARCHAR(100),
    scheduled_date VARCHAR(20), priority VARCHAR(10) DEFAULT 'Normal'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `production` (`id`,`order_code`,`description`,`stage`,`assigned_to`,`scheduled_date`,`priority`) VALUES (1,'AL-0248','Tarpaulin 4x8','Printing','Ramon S.',NULL,'Normal');

DROP TABLE IF EXISTS `payments`;
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(30), order_code VARCHAR(30), customer VARCHAR(150), total DOUBLE, paid DOUBLE,
    method VARCHAR(30), pay_date VARCHAR(20),
    reference_no VARCHAR(60), verification_status VARCHAR(20) DEFAULT 'Pending'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `payments` (`id`,`ref`,`order_code`,`customer`,`total`,`paid`,`method`,`pay_date`,`reference_no`,`verification_status`) VALUES (1,'PAY-0088','AL-0248','Padada National HS',2800,1400,'Cash','2026-11-12','','Pending');

DROP TABLE IF EXISTS `deliveries`;
CREATE TABLE IF NOT EXISTS deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), recipient VARCHAR(150), `type` VARCHAR(20), `schedule` VARCHAR(20),
    contact VARCHAR(50), address VARCHAR(255), status VARCHAR(30) DEFAULT 'Scheduled'
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `deliveries` (`id`,`order_code`,`recipient`,`type`,`schedule`,`contact`,`address`,`status`) VALUES (1,'AL-0248','Padada NHS','Delivery','2026-11-14','09171112048','School Office','Scheduled');

DROP TABLE IF EXISTS `logs`;
CREATE TABLE IF NOT EXISTS logs (
    id INT AUTO_INCREMENT PRIMARY KEY, `at` VARCHAR(20), `user` VARCHAR(120), action VARCHAR(60), module VARCHAR(40), detail VARCHAR(255)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (1,'2026-12-01 21:01','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (2,'2026-12-01 21:01','Andrea M.','Changed password','auth','');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (3,'2026-12-01 21:15','Andrea M.','Updated','payments','PAY-0088');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (4,'2026-12-01 21:17','Mark D.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (5,'2026-12-01 21:17','Mark D.','Changed password','auth','');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (6,'2026-12-01 21:19','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (7,'2026-12-01 21:20','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (8,'2026-12-01 21:20','Andrea M.','Login','auth','127.0.0.1');

DROP TABLE IF EXISTS `sessions`;
CREATE TABLE IF NOT EXISTS sessions (
    token VARCHAR(64) PRIMARY KEY, user_id INT, created BIGINT
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `sessions` (`token`,`user_id`,`created`) VALUES ('66e4ed396958986f94777203104223ac7c7599e74b9ccef1',1,1796131204694);
INSERT INTO `sessions` (`token`,`user_id`,`created`) VALUES ('6e545519b6c19ca1b765c92b3f6a807737d8b1b68b97be72',1,1796131228568);
INSERT INTO `sessions` (`token`,`user_id`,`created`) VALUES ('8cc129021b313835100a7e938f279f6877263b5f8126bc94',1,1796131173997);

