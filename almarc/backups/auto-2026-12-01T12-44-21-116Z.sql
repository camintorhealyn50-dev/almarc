-- Almarc Print Shop backup 2026-12-01T12:44:21.117Z
SET NAMES utf8mb4;

DROP TABLE IF EXISTS `users`;
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120), email VARCHAR(190) NOT NULL UNIQUE, role VARCHAR(20),
    status VARCHAR(20) DEFAULT 'Active', last_active VARCHAR(20), salt VARCHAR(32), password VARCHAR(128), must_change TINYINT DEFAULT 0
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (1,'Andrea M.','admin@almarc.local','admin','Active','2026-11-26 16:42','efbaadc7d00ac8f6','78e963e95315a593aa643817b0ac924ec06224b72d12e5a0ad3ee110eb3395f3',0);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (2,'Mark D.','sales@almarc.local','user','Active','2026-11-24 13:37','b1c2d3e4f5a60701','38704ad101c4fb604e1929cd106b3f041d9f464a793491098e84a4420a958ca2',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (3,'Leah R.','design@almarc.local','user','Active',NULL,'b1c2d3e4f5a60702','3ad293e9f978ce122b251261682868a2cb4a357d02cdfae70515f3177db5e749',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (4,'Carlo P.','stock@almarc.local','user','Active',NULL,'b1c2d3e4f5a60703','c2d5ade68896ad410dc171d36b001d2fa693744b1ad664ce3071add19efa36b7',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (5,'Ramon S.','production@almarc.local','user','Active',NULL,'b1c2d3e4f5a60704','33f7c78bfec7af2dbf1ec298390bf7f8ced09bea2e0f7eafa63a9f0b2def6c32',1);
INSERT INTO `users` (`id`,`name`,`email`,`role`,`status`,`last_active`,`salt`,`password`,`must_change`) VALUES (6,'Mark D.','staff@almarc.local','user','Active','2026-11-24 13:38','b1c2d3e4f5a60709','f644cb0a3cbbff996b7523c0b20da159d8add19e6c6a8d3c6ac99b8338812b14',1);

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
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (5,'AL-0249','STUDENT','Tarpaulin',1,1000,'2026-11-23','2026-11-28','Pending',1,1,0,NULL,NULL,NULL);
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (6,'AL-0243','RHEA','Tarpaulin',2,2000,'2026-11-23','2026-11-29','Pending',1,2,0,NULL,NULL,NULL);
INSERT INTO `orders` (`id`,`code`,`customer`,`product`,`qty`,`amount`,`order_date`,`due_date`,`status`,`material_id`,`material_qty`,`deducted`,`contact`,`organization`,`address`) VALUES (7,'AL-0242','lee','PVC',1,200,'2026-11-25','2026-11-26','Pending',NULL,1,0,NULL,NULL,NULL);

DROP TABLE IF EXISTS `order_items`;
CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT, product VARCHAR(150), width_ft DOUBLE, height_ft DOUBLE, qty INT,
    specs VARCHAR(255), unit_price DOUBLE, line_total DOUBLE, material_id INT NULL
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (1,1,'Tarpaulin 4x8 ft',NULL,NULL,1,NULL,2800,2800,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (2,2,'Event backdrop',NULL,NULL,1,NULL,4500,4500,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (3,3,'Customized mugs',NULL,NULL,24,NULL,150,3600,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (4,4,'Ref magnets',NULL,NULL,50,NULL,35,1750,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (5,5,'Tarpaulin',NULL,NULL,1,NULL,1000,1000,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (6,6,'Tarpaulin',NULL,NULL,2,NULL,1000,2000,NULL);
INSERT INTO `order_items` (`id`,`order_id`,`product`,`width_ft`,`height_ft`,`qty`,`specs`,`unit_price`,`line_total`,`material_id`) VALUES (7,7,'PVC',NULL,NULL,1,NULL,200,200,NULL);

DROP TABLE IF EXISTS `designs`;
CREATE TABLE IF NOT EXISTS designs (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), customer VARCHAR(150), file VARCHAR(255), product VARCHAR(150),
    submitted VARCHAR(20), status VARCHAR(30) DEFAULT 'For Review', file_url VARCHAR(255),
    revision_notes VARCHAR(500), agreed_price DOUBLE, approval_date VARCHAR(20), approval_method VARCHAR(30)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `designs` (`id`,`order_code`,`customer`,`file`,`product`,`submitted`,`status`,`file_url`,`revision_notes`,`agreed_price`,`approval_date`,`approval_method`) VALUES (1,'AL-0247','Municipality of Padada','Foundation-Day-v2.pdf','Tarpaulin','2026-11-13','For Review',NULL,NULL,NULL,NULL,NULL);
INSERT INTO `designs` (`id`,`order_code`,`customer`,`file`,`product`,`submitted`,`status`,`file_url`,`revision_notes`,`agreed_price`,`approval_date`,`approval_method`) VALUES (2,'AL-0249','STUDENT','Screenshot 2026-11-13 142051.png','Tarpaulin','','For Review','/uploads/1d48338e4ff269ee12081a38.png',NULL,NULL,NULL,NULL);

DROP TABLE IF EXISTS `materials`;
CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), sku VARCHAR(50), category VARCHAR(80), on_hand DOUBLE,
    unit VARCHAR(30), reorder_level DOUBLE, supplier VARCHAR(150), cost DOUBLE,
    purchase_unit VARCHAR(30), units_per_purchase DOUBLE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (1,'Tarpaulin 13oz','MAT-001','Printing Media',12,'meters',20,'Touchart',45,NULL,NULL);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (2,'Ink - Cyan','INK-CY','Ink & Toner',2,'bottles',5,'Touchart',350,NULL,NULL);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (3,'PVC ID Cards','PVC-01','ID Supplies',35,'pcs',50,'Local Supplier',8,NULL,NULL);
INSERT INTO `materials` (`id`,`name`,`sku`,`category`,`on_hand`,`unit`,`reorder_level`,`supplier`,`cost`,`purchase_unit`,`units_per_purchase`) VALUES (4,'Mug Blanks','MUG-01','Sublimation',64,'pcs',30,'Local Supplier',55,NULL,NULL);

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
INSERT INTO `payments` (`id`,`ref`,`order_code`,`customer`,`total`,`paid`,`method`,`pay_date`,`reference_no`,`verification_status`) VALUES (1,'PAY-0088','AL-0248','Padada National HS',2800,1400,'Cash','2026-11-12',NULL,'Pending');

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
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (1,'2026-11-23 20:58','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (2,'2026-11-23 20:58','Andrea M.','Changed password','auth','');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (3,'2026-11-23 21:05','Andrea M.','Created','orders','AL-0249');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (4,'2026-11-23 21:15','Andrea M.','Created','orders','AL-0243');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (5,'2026-11-23 22:49','','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (6,'2026-11-23 22:49','','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (7,'2026-11-23 22:50','','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (8,'2026-11-23 22:51','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (9,'2026-11-23 22:51','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (10,'2026-11-23 22:51','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (11,'2026-11-23 22:51','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (12,'2026-11-23 22:51','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (13,'2026-11-23 22:52','staff@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (14,'2026-11-24 12:03','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (15,'2026-11-24 12:08','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (16,'2026-11-24 12:08','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (17,'2026-11-24 12:08','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (18,'2026-11-24 12:08','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (19,'2026-11-24 12:52','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (20,'2026-11-24 12:52','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (21,'2026-11-24 13:07','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (22,'2026-11-24 13:07','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (23,'2026-11-24 13:07','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (24,'2026-11-24 13:07','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (25,'2026-11-24 13:07','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (26,'2026-11-24 13:18','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (27,'2026-11-24 13:18','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (28,'2026-11-24 13:18','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (29,'2026-11-24 13:28','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (30,'2026-11-24 13:31','staff@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (31,'2026-11-24 13:31','staff@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (32,'2026-11-24 13:35','Mark D.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (33,'2026-11-24 13:37','Mark D.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (34,'2026-11-24 13:37','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (35,'2026-11-24 13:38','Mark D.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (36,'2026-11-25 17:45','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (37,'2026-11-25 17:46','Andrea M.','Changed password','auth','');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (38,'2026-11-25 18:49','Andrea M.','Uploaded file','designs','Screenshot 2026-11-13 142051.png');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (39,'2026-11-25 18:49','Andrea M.','Uploaded file','designs','Screenshot 2026-11-13 142051.png');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (40,'2026-11-25 18:49','Andrea M.','Created','designs','AL-0249');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (41,'2026-11-25 18:51','Andrea M.','Created','orders','AL-0242');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (42,'2026-11-26 16:42','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (43,'2026-11-26 16:42','Andrea M.','Login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (44,'2026-11-26 16:50','Andrea M.','Changed password','auth','');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (45,'2026-12-01 12:12','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (46,'2026-12-01 12:12','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (47,'2026-12-01 12:12','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (48,'2026-12-01 12:12','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (49,'2026-12-01 12:12','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (50,'2026-12-01 16:32','admin@almarc.local','Failed login','auth','127.0.0.1');
INSERT INTO `logs` (`id`,`at`,`user`,`action`,`module`,`detail`) VALUES (51,'2026-12-01 16:32','admin@almarc.local','Failed login','auth','127.0.0.1');

DROP TABLE IF EXISTS `sessions`;
CREATE TABLE IF NOT EXISTS sessions (
    token VARCHAR(64) PRIMARY KEY, user_id INT, created BIGINT
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO `sessions` (`token`,`user_id`,`created`) VALUES ('4a12634cfc93950b4a2094141a0cbb7089f43381a24ab258',1,1795682560532);

