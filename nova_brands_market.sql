-- NŌVA | إنشاء الجداول وإضافة البيانات التجريبية
-- اختر قاعدة البيانات المستهدفة في phpMyAdmin قبل استيراد الملف.

SET NAMES utf8mb4;

-- ---------------------------------------------------------
-- 1. جدول المستخدمين الموحد (عملاء، تجار، مناديب، مدراء مخازن، أدمن)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `email` VARCHAR(100) NOT NULL UNIQUE,
  `phone` VARCHAR(20) NOT NULL UNIQUE,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'merchant', 'warehouse_manager', 'courier', 'supplier', 'admin') NOT NULL DEFAULT 'customer',
  `account_status` ENUM('pending', 'active', 'suspended', 'rejected') NOT NULL DEFAULT 'active',
  `avatar` VARCHAR(255) NULL,
  `governorate` VARCHAR(50) NULL,
  `city` VARCHAR(50) NULL,
  `address` VARCHAR(255) NULL,
  `remember_token` VARCHAR(100) NULL,
  `email_verified_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 2. جدول بيانات العملاء الإضافية (Customers)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `customers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `national_id` VARCHAR(14) NULL,
  `gender` ENUM('male', 'female') NULL,
  `birth_date` DATE NULL,
  `wallet_balance` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `rating` DECIMAL(2, 1) NOT NULL DEFAULT 5.0,
  `reports_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_customers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 3. جدول التجار (Merchants)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `merchants` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `tax_number` VARCHAR(50) NULL,
  `commercial_register` VARCHAR(50) NULL,
  `activity_type` VARCHAR(50) NULL,
  `registration_code` VARCHAR(30) NULL UNIQUE COMMENT 'مثال: BR-2026-004217',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_merchants_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 4. جدول التصنيفات (Categories)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `slug` VARCHAR(120) NOT NULL UNIQUE,
  `icon` VARCHAR(255) NULL,
  `image` VARCHAR(255) NULL,
  `is_featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 5. جدول العلامات التجارية / البراندات (Brands)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `brands` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `merchant_id` BIGINT UNSIGNED NOT NULL,
  `category_id` BIGINT UNSIGNED NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` TEXT NULL,
  `country_of_origin` VARCHAR(50) NOT NULL DEFAULT 'مصر',
  `phone` VARCHAR(20) NULL,
  `email` VARCHAR(100) NULL,
  `logo` VARCHAR(255) NULL,
  `governorate` VARCHAR(50) NULL,
  `city` VARCHAR(50) NULL,
  `address` VARCHAR(255) NULL,
  `facebook_url` VARCHAR(255) NULL,
  `instagram_url` VARCHAR(255) NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `is_featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_brands_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_brands_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 6. جدول الموردين (Suppliers) وتعاملاتهم
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `suppliers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `contact_person` VARCHAR(100) NOT NULL,
  `products_type` VARCHAR(50) NULL,
  `tax_number` VARCHAR(20) NULL,
  `supply_period_days` INT UNSIGNED NULL,
  `shipments_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_suppliers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `merchant_supplier_transactions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `merchant_id` BIGINT UNSIGNED NOT NULL,
  `supplier_id` BIGINT UNSIGNED NOT NULL,
  `transaction_date` DATE NOT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_mst_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mst_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 7. جدول المخازن ومدراء المخازن (Warehouses)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `warehouse_managers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `hire_date` DATE NULL,
  `department` VARCHAR(50) NULL,
  `shift` VARCHAR(30) NULL,
  `admin_notes` VARCHAR(500) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_wm_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `warehouses` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(100) NOT NULL,
  `manager_id` BIGINT UNSIGNED NULL,
  `governorate` VARCHAR(50) NULL,
  `address` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_warehouse_manager` FOREIGN KEY (`manager_id`) REFERENCES `warehouse_managers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 8. جدول المنتجات (Products) ومخزونها
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `products` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `brand_id` BIGINT UNSIGNED NOT NULL,
  `category_id` BIGINT UNSIGNED NULL,
  `warehouse_id` BIGINT UNSIGNED NULL,
  `sku` VARCHAR(30) NOT NULL UNIQUE COMMENT 'مثال: LB-BAG-001',
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(500) NULL,
  `price` DECIMAL(10, 2) NOT NULL,
  `price_before_discount` DECIMAL(10, 2) NULL,
  `discount_percentage` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  `stock_quantity` INT NOT NULL DEFAULT 0,
  `min_order_quantity` INT NOT NULL DEFAULT 1,
  `low_stock_threshold` INT NOT NULL DEFAULT 5,
  `images` JSON NULL COMMENT 'مصفوفة روابط الصور',
  `sizes` JSON NULL COMMENT 'المقاسات المتاحة',
  `colors` JSON NULL COMMENT 'الألوان المتاحة',
  `is_customizable` BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'قابل للتخصيص',
  `prep_time` VARCHAR(20) NULL COMMENT 'مدة التجهيز',
  `status` ENUM('active', 'inactive', 'out_of_stock') NOT NULL DEFAULT 'active',
  `rating` DECIMAL(2, 1) NOT NULL DEFAULT 0.0,
  `ratings_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `sales_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_products_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_products_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 9. جدول المناديب (Couriers)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `couriers` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL UNIQUE,
  `work_zone` VARCHAR(50) NULL,
  `hire_date` DATE NULL,
  `visits_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `violations_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `last_visit_date` DATE NULL,
  `last_visit_time` TIME NULL,
  `mission_status` VARCHAR(50) NULL,
  `rating` DECIMAL(2, 1) NOT NULL DEFAULT 5.0,
  `manager_notes` VARCHAR(500) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_couriers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 10. جدول الطلبات (Orders) وتفاصيلها
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `orders` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(30) NOT NULL UNIQUE COMMENT 'مثال: #LB-1052 أو NV-10482',
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `merchant_id` BIGINT UNSIGNED NOT NULL,
  `courier_id` BIGINT UNSIGNED NULL,
  `status` ENUM('new', 'preparing', 'delivered_to_warehouse', 'out_for_delivery', 'completed', 'cancelled', 'returned') NOT NULL DEFAULT 'new',
  `items_count` INT UNSIGNED NOT NULL DEFAULT 1,
  `subtotal` DECIMAL(10, 2) NOT NULL,
  `shipping_fee` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(10, 2) NOT NULL,
  `delivery_address` VARCHAR(255) NOT NULL,
  `confirmed_at` TIMESTAMP NULL,
  `prep_started_at` TIMESTAMP NULL,
  `ready_for_delivery_at` TIMESTAMP NULL,
  `delivered_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_orders_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_orders_courier` FOREIGN KEY (`courier_id`) REFERENCES `couriers` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `unit_price` DECIMAL(10, 2) NOT NULL,
  `selected_size` VARCHAR(50) NULL,
  `selected_color` VARCHAR(50) NULL,
  `customization_notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 11. جدول المدفوعات (Payments) وزيارات المندوب
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `payments` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` BIGINT UNSIGNED NOT NULL,
  `payment_type` ENUM('full', 'partial', 'refund') NOT NULL DEFAULT 'full',
  `payment_method` ENUM('cash_on_delivery', 'card', 'wallet', 'instapay') NOT NULL DEFAULT 'cash_on_delivery',
  `amount` DECIMAL(10, 2) NOT NULL,
  `remaining_amount` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  `status` ENUM('pending', 'escrow_held', 'paid', 'refunded', 'failed') NOT NULL DEFAULT 'pending',
  `transaction_reference` VARCHAR(50) NULL,
  `notes` VARCHAR(255) NULL,
  `paid_at` TIMESTAMP NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `courier_visits` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `courier_id` BIGINT UNSIGNED NOT NULL,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `order_id` BIGINT UNSIGNED NULL,
  `visit_date` DATE NOT NULL,
  `status` ENUM('scheduled', 'completed', 'failed') NOT NULL DEFAULT 'scheduled',
  `notes` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_cv_courier` FOREIGN KEY (`courier_id`) REFERENCES `couriers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cv_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cv_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------
-- 12. جداول تطبيق الموبايل (المفضلة، سجل البحث، السلة، الإشعارات، التقييمات)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS `favorites` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_favorite` (`customer_id`, `product_id`),
  CONSTRAINT `fk_fav_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_fav_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `search_histories` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NULL,
  `query` VARCHAR(150) NOT NULL,
  `results_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_sh_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `selected_size` VARCHAR(50) NULL,
  `selected_color` VARCHAR(50) NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_cart_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cart_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `app_notifications` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `type` ENUM('orders', 'offers', 'brands', 'system') NOT NULL DEFAULT 'system',
  `title` VARCHAR(150) NOT NULL,
  `body` TEXT NOT NULL,
  `reference_id` BIGINT UNSIGNED NULL,
  `is_read` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` BIGINT UNSIGNED NOT NULL,
  `customer_id` BIGINT UNSIGNED NOT NULL,
  `order_id` BIGINT UNSIGNED NULL,
  `rating` TINYINT UNSIGNED NOT NULL CHECK (`rating` BETWEEN 1 AND 5),
  `comment` TEXT NULL,
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_rev_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------
-- بيانات NŌVA التجريبية. اختر قاعدة البيانات المستهدفة قبل الاستيراد.
-- كلمة المرور لحسابات الاختبار NovaDemo2026!
-- customer@nova-demo.example.test | merchant@nova-demo.example.test | warehouse@nova-demo.example.test

START TRANSACTION;

SET @demo_password = '$2y$10$UzsPPukOWwpvZKmLC5NNd.4PoVEBqfkdpCSVxtP2BPIRxHWB5lYHS';
SET @existing_demo_merchant_user = (
    SELECT u.id FROM users AS u
    INNER JOIN merchants AS m ON m.user_id = u.id
    WHERE m.registration_code = 'NOVA-DEMO-MERCHANT' AND u.role = 'merchant'
);

INSERT INTO users (name, email, phone, password, role, governorate, city, address)
SELECT demo.name, demo.email, demo.phone, @demo_password, demo.role, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي'
FROM (
    SELECT 'سلمى أحمد' AS name, 'customer@nova-demo.example.test' AS email, '+12025550101' AS phone, 'customer' AS role
    UNION ALL SELECT 'عمر خالد', 'merchant@nova-demo.example.test', '+12025550102', 'merchant'
    UNION ALL SELECT 'مريم علي', 'warehouse@nova-demo.example.test', '+12025550103', 'warehouse_manager'
    UNION ALL SELECT 'أحمد محمود', 'courier@nova-demo.example.test', '+12025550104', 'courier'
    UNION ALL SELECT 'هند حسن', 'supplier@nova-demo.example.test', '+12025550105', 'supplier'
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM users WHERE users.email = demo.email AND users.role = demo.role)
  AND (demo.role <> 'merchant' OR @existing_demo_merchant_user IS NULL);

SET @customer_user = (SELECT id FROM users WHERE email = 'customer@nova-demo.example.test' AND role = 'customer');
SET @merchant_user = COALESCE(
    @existing_demo_merchant_user,
    (SELECT id FROM users WHERE email = 'merchant@nova-demo.example.test' AND role = 'merchant')
);
SET @warehouse_user = (SELECT id FROM users WHERE email = 'warehouse@nova-demo.example.test' AND role = 'warehouse_manager');
SET @courier_user = (SELECT id FROM users WHERE email = 'courier@nova-demo.example.test' AND role = 'courier');
SET @supplier_user = (SELECT id FROM users WHERE email = 'supplier@nova-demo.example.test' AND role = 'supplier');

INSERT INTO customers (user_id, wallet_balance)
SELECT @customer_user, 150.00 WHERE NOT EXISTS (SELECT 1 FROM customers WHERE user_id = @customer_user);

INSERT INTO merchants (user_id, activity_type, registration_code)
SELECT @merchant_user, 'منتجات محلية', 'NOVA-DEMO-MERCHANT'
WHERE NOT EXISTS (SELECT 1 FROM merchants WHERE user_id = @merchant_user);

INSERT INTO warehouse_managers (user_id, username, department, shift)
SELECT @warehouse_user, 'nova-demo-warehouse', 'المخزون', 'صباحي'
WHERE NOT EXISTS (SELECT 1 FROM warehouse_managers WHERE user_id = @warehouse_user);

INSERT INTO couriers (user_id, work_zone, visits_count, rating)
SELECT @courier_user, 'شرق القاهرة', 1, 4.8
WHERE NOT EXISTS (SELECT 1 FROM couriers WHERE user_id = @courier_user);

INSERT INTO suppliers (user_id, contact_person, products_type, supply_period_days, shipments_count)
SELECT @supplier_user, 'هند حسن', 'أقمشة ومستلزمات تغليف', 7, 1
WHERE NOT EXISTS (SELECT 1 FROM suppliers WHERE user_id = @supplier_user);

SET @customer = (SELECT id FROM customers WHERE user_id = @customer_user);
SET @merchant = (SELECT id FROM merchants WHERE user_id = @merchant_user);
SET @manager = (SELECT id FROM warehouse_managers WHERE user_id = @warehouse_user);
SET @courier = (SELECT id FROM couriers WHERE user_id = @courier_user);
SET @supplier = (SELECT id FROM suppliers WHERE user_id = @supplier_user);

INSERT INTO warehouses (manager_id, name, governorate, address)
SELECT @manager, 'مخزن NŌVA التجريبي', 'القاهرة', 'مدينة نصر، موقع تجريبي'
WHERE NOT EXISTS (
    SELECT 1 FROM warehouses WHERE manager_id = @manager AND name = 'مخزن NŌVA التجريبي'
);
SET @warehouse = (SELECT MIN(id) FROM warehouses WHERE manager_id = @manager AND name = 'مخزن NŌVA التجريبي');

INSERT INTO categories (name, slug, is_featured)
SELECT demo.name, demo.slug, TRUE
FROM (
    SELECT 'حقائب وإكسسوارات' AS name, 'nova-demo-accessories' AS slug
    UNION ALL SELECT 'منزل وهدايا', 'nova-demo-home'
    UNION ALL SELECT 'ملابس', 'nova-demo-clothing'
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE categories.slug = demo.slug);

SET @accessories = (SELECT id FROM categories WHERE slug = 'nova-demo-accessories');
SET @home = (SELECT id FROM categories WHERE slug = 'nova-demo-home');
SET @clothing = (SELECT id FROM categories WHERE slug = 'nova-demo-clothing');

INSERT INTO brands (merchant_id, category_id, name, description, status, is_featured)
SELECT @merchant, demo.category_id, demo.name, demo.description, 'approved', TRUE
FROM (
    SELECT @accessories AS category_id, 'خيط ولون [تجريبي]' AS name, 'حقائب وملابس محلية' AS description
    UNION ALL SELECT @home, 'دار نون [تجريبي]', 'قطع منزلية وهدايا بسيطة'
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM brands WHERE merchant_id = @merchant AND brands.name = demo.name);

SET @thread = (SELECT MIN(id) FROM brands WHERE merchant_id = @merchant AND name = 'خيط ولون [تجريبي]');
SET @home_brand = (SELECT MIN(id) FROM brands WHERE merchant_id = @merchant AND name = 'دار نون [تجريبي]');

INSERT INTO products (brand_id, category_id, warehouse_id, sku, name, description, price, stock_quantity,
                      status, sizes, colors, rating, ratings_count, sales_count)
SELECT demo.brand_id, demo.category_id, @warehouse, demo.sku, demo.name, demo.description, demo.price, demo.stock,
       IF(demo.stock = 0, 'out_of_stock', 'active'), demo.sizes, demo.colors,
       IF(demo.sku = 'NOVA-DEMO-BAG', 5.0, 0.0), IF(demo.sku = 'NOVA-DEMO-BAG', 1, 0),
       CASE demo.sku WHEN 'NOVA-DEMO-BAG' THEN 1 WHEN 'NOVA-DEMO-POUCH' THEN 2 ELSE 0 END
FROM (
    SELECT @thread AS brand_id, @accessories AS category_id, 'NOVA-DEMO-BAG' AS sku, 'حقيبة قماش' AS name,
           'حقيبة يومية من القطن' AS description, 300.00 AS price, 24 AS stock,
           JSON_ARRAY('مقاس واحد') AS sizes, JSON_ARRAY('بيج', 'أسود') AS colors
    UNION ALL SELECT @thread, @accessories, 'NOVA-DEMO-POUCH', 'جراب قماش', 'جراب صغير للأغراض اليومية',
                     55.00, 16, JSON_ARRAY('مقاس واحد'), JSON_ARRAY('زيتي')
    UNION ALL SELECT @thread, @clothing, 'NOVA-DEMO-TEE', 'تيشيرت قطني', 'تيشيرت بقصة مريحة',
                     460.00, 3, JSON_ARRAY('S', 'M', 'L'), JSON_ARRAY('أبيض', 'أسود')
    UNION ALL SELECT @home_brand, @home, 'NOVA-DEMO-MUG', 'كوب خزف', 'كوب خزف بلون أزرق',
                     240.00, 12, JSON_ARRAY('350 مل'), JSON_ARRAY('أزرق')
    UNION ALL SELECT @home_brand, @home, 'NOVA-DEMO-CANDLE', 'شمعة فانيليا', 'شمعة معطرة في وعاء زجاجي',
                     185.00, 0, JSON_ARRAY('180 جم'), JSON_ARRAY('أبيض')
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM products WHERE products.sku = demo.sku);

SET @bag = (SELECT id FROM products WHERE sku = 'NOVA-DEMO-BAG' AND brand_id = @thread);
SET @pouch = (SELECT id FROM products WHERE sku = 'NOVA-DEMO-POUCH' AND brand_id = @thread);
SET @tee = (SELECT id FROM products WHERE sku = 'NOVA-DEMO-TEE' AND brand_id = @thread);
SET @mug = (SELECT id FROM products WHERE sku = 'NOVA-DEMO-MUG' AND brand_id = @home_brand);

INSERT INTO orders (order_number, customer_id, merchant_id, courier_id, status, items_count, subtotal,
                    shipping_fee, total_amount, delivery_address, delivered_at)
SELECT demo.number, @customer, @merchant, demo.courier, demo.status, demo.items, demo.subtotal,
       35.00, demo.subtotal + 35.00, 'مدينة نصر، عنوان تسليم تجريبي', demo.delivered_at
FROM (
    SELECT 'NOVA-DEMO-001' AS number, @courier AS courier, 'completed' AS status, 3 AS items,
           410.00 AS subtotal, CURRENT_TIMESTAMP - INTERVAL 2 DAY AS delivered_at
    UNION ALL SELECT 'NOVA-DEMO-002', @courier, 'out_for_delivery', 1, 240.00, NULL
    UNION ALL SELECT 'NOVA-DEMO-003', NULL, 'preparing', 1, 460.00, NULL
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM orders WHERE order_number = demo.number);

SET @completed = (SELECT id FROM orders WHERE order_number = 'NOVA-DEMO-001' AND customer_id = @customer AND merchant_id = @merchant);
SET @delivery = (SELECT id FROM orders WHERE order_number = 'NOVA-DEMO-002' AND customer_id = @customer AND merchant_id = @merchant);
SET @preparing = (SELECT id FROM orders WHERE order_number = 'NOVA-DEMO-003' AND customer_id = @customer AND merchant_id = @merchant);

INSERT INTO order_items (order_id, product_id, quantity, unit_price, selected_size, selected_color)
SELECT demo.order_id, demo.product_id, demo.quantity, demo.unit_price, demo.selected_size, demo.selected_color
FROM (
    SELECT @completed AS order_id, @bag AS product_id, 1 AS quantity, 300.00 AS unit_price,
           'مقاس واحد' AS selected_size, 'بيج' AS selected_color
    UNION ALL SELECT @completed, @pouch, 2, 55.00, 'مقاس واحد', 'زيتي'
    UNION ALL SELECT @delivery, @mug, 1, 240.00, '350 مل', 'أزرق'
    UNION ALL SELECT @preparing, @tee, 1, 460.00, 'M', 'أبيض'
) AS demo
WHERE NOT EXISTS (
    SELECT 1 FROM order_items WHERE order_items.order_id = demo.order_id AND order_items.product_id = demo.product_id
);

INSERT INTO payments (order_id, payment_method, amount, status, transaction_reference, paid_at)
SELECT demo.order_id, demo.method, demo.amount, demo.status, demo.reference, demo.paid_at
FROM (
    SELECT @completed AS order_id, 'card' AS method, 445.00 AS amount, 'paid' AS status,
           'NOVA-DEMO-PAY-001' AS reference, CURRENT_TIMESTAMP - INTERVAL 3 DAY AS paid_at
    UNION ALL SELECT @delivery, 'cash_on_delivery', 275.00, 'pending', 'NOVA-DEMO-PAY-002', NULL
    UNION ALL SELECT @preparing, 'wallet', 495.00, 'escrow_held', 'NOVA-DEMO-PAY-003', NULL
) AS demo
WHERE NOT EXISTS (
    SELECT 1 FROM payments WHERE payments.order_id = demo.order_id AND transaction_reference = demo.reference
);

INSERT INTO courier_visits (courier_id, customer_id, order_id, visit_date, status)
SELECT @courier, @customer, @delivery, CURRENT_DATE, 'scheduled'
WHERE NOT EXISTS (SELECT 1 FROM courier_visits WHERE order_id = @delivery AND courier_id = @courier);

INSERT INTO favorites (customer_id, product_id)
SELECT @customer, @mug
WHERE NOT EXISTS (SELECT 1 FROM favorites WHERE customer_id = @customer AND product_id = @mug);

INSERT INTO cart_items (customer_id, product_id, quantity, selected_size, selected_color)
SELECT @customer, @bag, 2, 'مقاس واحد', 'أسود'
WHERE NOT EXISTS (
    SELECT 1 FROM cart_items WHERE customer_id = @customer AND product_id = @bag AND selected_color = 'أسود'
);

INSERT INTO search_histories (user_id, `query`, results_count)
SELECT @customer_user, 'حقيبة قماش', 1
WHERE NOT EXISTS (SELECT 1 FROM search_histories WHERE user_id = @customer_user AND `query` = 'حقيبة قماش');

INSERT INTO app_notifications (user_id, type, title, body, reference_id)
SELECT demo.user_id, demo.type, demo.title, demo.body, demo.reference_id
FROM (
    SELECT @customer_user AS user_id, 'orders' AS type, 'طلبك في الطريق [تجريبي]' AS title,
           'الطلب NOVA-DEMO-002 خرج للتسليم.' AS body, @delivery AS reference_id
    UNION ALL SELECT @merchant_user, 'orders', 'طلب جديد للتجهيز [تجريبي]',
                     'راجع أصناف الطلب NOVA-DEMO-003.', @preparing
    UNION ALL SELECT @warehouse_user, 'system', 'مخزون منخفض [تجريبي]',
                     'الكمية المتوفرة من التيشيرت القطني 3 قطع.', @tee
) AS demo
WHERE NOT EXISTS (SELECT 1 FROM app_notifications WHERE app_notifications.user_id = demo.user_id AND app_notifications.title = demo.title);

INSERT INTO product_reviews (product_id, customer_id, order_id, rating, comment)
SELECT @bag, @customer, @completed, 5, 'الخامة جيدة واللون مطابق للوصف.'
WHERE NOT EXISTS (
    SELECT 1 FROM product_reviews WHERE product_id = @bag AND customer_id = @customer AND order_id = @completed
);

INSERT INTO merchant_supplier_transactions (merchant_id, supplier_id, transaction_date, amount, notes)
SELECT @merchant, @supplier, CURRENT_DATE - INTERVAL 7 DAY, 1250.00, 'NOVA-DEMO-SUPPLY-001'
WHERE NOT EXISTS (
    SELECT 1 FROM merchant_supplier_transactions WHERE merchant_id = @merchant AND supplier_id = @supplier AND notes = 'NOVA-DEMO-SUPPLY-001'
);

COMMIT;
