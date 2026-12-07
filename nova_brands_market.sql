-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 07, 2026 at 12:45 PM
-- Server version: 8.4.3
-- PHP Version: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `nova_brands_market`
--

-- --------------------------------------------------------

--
-- Table structure for table `app_notifications`
--

CREATE TABLE `app_notifications` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `type` enum('orders','offers','brands','system') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'system',
  `title` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `reference_id` bigint UNSIGNED DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `app_notifications`
--

INSERT INTO `app_notifications` (`id`, `user_id`, `type`, `title`, `body`, `reference_id`, `is_read`, `created_at`, `updated_at`) VALUES
(1, 31, 'orders', 'طلبك في الطريق [تجريبي]', 'الطلب NOVA-DEMO-002 خرج للتسليم.', 10, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(2, 32, 'orders', 'طلب جديد للتجهيز [تجريبي]', 'راجع أصناف الطلب NOVA-DEMO-003.', 11, 1, '2026-11-29 22:26:32', '2026-12-06 20:28:51'),
(3, 33, 'system', 'مخزون منخفض [تجريبي]', 'الكمية المتوفرة من التيشيرت القطني 3 قطع.', 17, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `brands`
--

CREATE TABLE `brands` (
  `id` bigint UNSIGNED NOT NULL,
  `merchant_id` bigint UNSIGNED NOT NULL,
  `category_id` bigint UNSIGNED DEFAULT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `country_of_origin` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'مصر',
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `logo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `governorate` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `facebook_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `instagram_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `is_featured` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `brands`
--

INSERT INTO `brands` (`id`, `merchant_id`, `category_id`, `name`, `description`, `country_of_origin`, `phone`, `email`, `logo`, `governorate`, `city`, `address`, `facebook_url`, `instagram_url`, `status`, `is_featured`, `created_at`, `updated_at`) VALUES
(13, 9, 54, 'خيط ولون [تجريبي]', 'حقائب وملابس محلية', 'مصر', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'approved', 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(14, 9, 55, 'دار نون [تجريبي]', 'قطع منزلية وهدايا بسيطة', 'مصر', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 'approved', 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` bigint UNSIGNED NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED NOT NULL,
  `quantity` int UNSIGNED NOT NULL DEFAULT '1',
  `selected_size` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `selected_color` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cart_items`
--

INSERT INTO `cart_items` (`id`, `customer_id`, `product_id`, `quantity`, `selected_size`, `selected_color`, `created_at`, `updated_at`) VALUES
(4, 12, 15, 2, 'مقاس واحد', 'أسود', '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_featured` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `slug`, `icon`, `image`, `is_featured`, `created_at`, `updated_at`) VALUES
(54, 'حقائب وإكسسوارات', 'nova-demo-accessories', NULL, NULL, 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(55, 'منزل وهدايا', 'nova-demo-home', NULL, NULL, 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(56, 'ملابس', 'nova-demo-clothing', NULL, NULL, 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `couriers`
--

CREATE TABLE `couriers` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `work_zone` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hire_date` date DEFAULT NULL,
  `visits_count` int UNSIGNED NOT NULL DEFAULT '0',
  `violations_count` int UNSIGNED NOT NULL DEFAULT '0',
  `last_visit_date` date DEFAULT NULL,
  `last_visit_time` time DEFAULT NULL,
  `mission_status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rating` decimal(2,1) NOT NULL DEFAULT '5.0',
  `manager_notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `couriers`
--

INSERT INTO `couriers` (`id`, `user_id`, `work_zone`, `hire_date`, `visits_count`, `violations_count`, `last_visit_date`, `last_visit_time`, `mission_status`, `rating`, `manager_notes`, `created_at`, `updated_at`) VALUES
(1, 34, 'شرق القاهرة', NULL, 1, 0, NULL, NULL, NULL, 4.8, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `courier_visits`
--

CREATE TABLE `courier_visits` (
  `id` bigint UNSIGNED NOT NULL,
  `courier_id` bigint UNSIGNED NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `order_id` bigint UNSIGNED DEFAULT NULL,
  `visit_date` date NOT NULL,
  `status` enum('scheduled','completed','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'scheduled',
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `courier_visits`
--

INSERT INTO `courier_visits` (`id`, `courier_id`, `customer_id`, `order_id`, `visit_date`, `status`, `notes`, `created_at`, `updated_at`) VALUES
(1, 1, 12, 10, '2026-11-30', 'scheduled', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `customers`
--

CREATE TABLE `customers` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `national_id` varchar(14) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `gender` enum('male','female') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `birth_date` date DEFAULT NULL,
  `wallet_balance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `rating` decimal(2,1) NOT NULL DEFAULT '5.0',
  `reports_count` int UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `customers`
--

INSERT INTO `customers` (`id`, `user_id`, `national_id`, `gender`, `birth_date`, `wallet_balance`, `rating`, `reports_count`, `created_at`, `updated_at`) VALUES
(12, 31, NULL, NULL, NULL, 150.00, 5.0, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `dashboard_order_notes`
--

CREATE TABLE `dashboard_order_notes` (
  `id` bigint UNSIGNED NOT NULL,
  `order_id` bigint UNSIGNED NOT NULL,
  `author_id` bigint UNSIGNED NOT NULL,
  `body` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `favorites`
--

CREATE TABLE `favorites` (
  `id` bigint UNSIGNED NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `favorites`
--

INSERT INTO `favorites` (`id`, `customer_id`, `product_id`, `created_at`) VALUES
(4, 12, 18, '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `merchants`
--

CREATE TABLE `merchants` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `tax_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `commercial_register` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `activity_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `registration_code` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'مثال: BR-2026-004217',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `merchants`
--

INSERT INTO `merchants` (`id`, `user_id`, `tax_number`, `commercial_register`, `activity_type`, `registration_code`, `created_at`, `updated_at`) VALUES
(9, 32, NULL, NULL, 'منتجات محلية', 'NOVA-DEMO-MERCHANT', '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `merchant_supplier_transactions`
--

CREATE TABLE `merchant_supplier_transactions` (
  `id` bigint UNSIGNED NOT NULL,
  `merchant_id` bigint UNSIGNED NOT NULL,
  `supplier_id` bigint UNSIGNED NOT NULL,
  `transaction_date` date NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `merchant_supplier_transactions`
--

INSERT INTO `merchant_supplier_transactions` (`id`, `merchant_id`, `supplier_id`, `transaction_date`, `amount`, `notes`, `created_at`, `updated_at`) VALUES
(1, 9, 1, '2026-11-23', 1250.00, 'NOVA-DEMO-SUPPLY-001', '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` bigint UNSIGNED NOT NULL,
  `order_number` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'مثال: #LB-1052 أو NV-10482',
  `customer_id` bigint UNSIGNED NOT NULL,
  `merchant_id` bigint UNSIGNED NOT NULL,
  `courier_id` bigint UNSIGNED DEFAULT NULL,
  `status` enum('new','preparing','delivered_to_warehouse','out_for_delivery','completed','cancelled','returned') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'new',
  `items_count` int UNSIGNED NOT NULL DEFAULT '1',
  `subtotal` decimal(10,2) NOT NULL,
  `shipping_fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(10,2) NOT NULL,
  `delivery_address` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `confirmed_at` timestamp NULL DEFAULT NULL,
  `prep_started_at` timestamp NULL DEFAULT NULL,
  `ready_for_delivery_at` timestamp NULL DEFAULT NULL,
  `delivered_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `order_number`, `customer_id`, `merchant_id`, `courier_id`, `status`, `items_count`, `subtotal`, `shipping_fee`, `total_amount`, `delivery_address`, `confirmed_at`, `prep_started_at`, `ready_for_delivery_at`, `delivered_at`, `created_at`, `updated_at`) VALUES
(9, 'NOVA-DEMO-001', 12, 9, 1, 'completed', 3, 410.00, 35.00, 445.00, 'مدينة نصر، عنوان تسليم تجريبي', NULL, NULL, NULL, '2026-11-27 22:26:32', '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(10, 'NOVA-DEMO-002', 12, 9, 1, 'out_for_delivery', 1, 240.00, 35.00, 275.00, 'مدينة نصر، عنوان تسليم تجريبي', NULL, NULL, NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(11, 'NOVA-DEMO-003', 12, 9, NULL, 'preparing', 1, 460.00, 35.00, 495.00, 'مدينة نصر، عنوان تسليم تجريبي', NULL, NULL, NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` bigint UNSIGNED NOT NULL,
  `order_id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED NOT NULL,
  `quantity` int UNSIGNED NOT NULL,
  `unit_price` decimal(10,2) NOT NULL,
  `selected_size` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `selected_color` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customization_notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`, `selected_size`, `selected_color`, `customization_notes`, `created_at`, `updated_at`) VALUES
(11, 9, 15, 1, 300.00, 'مقاس واحد', 'بيج', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(12, 9, 16, 2, 55.00, 'مقاس واحد', 'زيتي', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(13, 10, 18, 1, 240.00, '350 مل', 'أزرق', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(14, 11, 17, 1, 460.00, 'M', 'أبيض', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` bigint UNSIGNED NOT NULL,
  `order_id` bigint UNSIGNED NOT NULL,
  `payment_type` enum('full','partial','refund') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'full',
  `payment_method` enum('cash_on_delivery','card','wallet','instapay') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'cash_on_delivery',
  `amount` decimal(10,2) NOT NULL,
  `remaining_amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` enum('pending','escrow_held','paid','refunded','failed') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `transaction_reference` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paid_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `order_id`, `payment_type`, `payment_method`, `amount`, `remaining_amount`, `status`, `transaction_reference`, `notes`, `paid_at`, `created_at`, `updated_at`) VALUES
(7, 9, 'full', 'card', 445.00, 0.00, 'paid', 'NOVA-DEMO-PAY-001', NULL, '2026-11-26 22:26:32', '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(8, 10, 'full', 'cash_on_delivery', 275.00, 0.00, 'pending', 'NOVA-DEMO-PAY-002', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(9, 11, 'full', 'wallet', 495.00, 0.00, 'escrow_held', 'NOVA-DEMO-PAY-003', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` bigint UNSIGNED NOT NULL,
  `brand_id` bigint UNSIGNED NOT NULL,
  `category_id` bigint UNSIGNED DEFAULT NULL,
  `warehouse_id` bigint UNSIGNED DEFAULT NULL,
  `sku` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'مثال: LB-BAG-001',
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price` decimal(10,2) NOT NULL,
  `price_before_discount` decimal(10,2) DEFAULT NULL,
  `discount_percentage` decimal(5,2) NOT NULL DEFAULT '0.00',
  `stock_quantity` int NOT NULL DEFAULT '0',
  `min_order_quantity` int NOT NULL DEFAULT '1',
  `low_stock_threshold` int NOT NULL DEFAULT '5',
  `images` json DEFAULT NULL COMMENT 'مصفوفة روابط الصور',
  `sizes` json DEFAULT NULL COMMENT 'المقاسات المتاحة',
  `colors` json DEFAULT NULL COMMENT 'الألوان المتاحة',
  `is_customizable` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'قابل للتخصيص',
  `prep_time` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'مدة التجهيز',
  `status` enum('active','inactive','out_of_stock') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `rating` decimal(2,1) NOT NULL DEFAULT '0.0',
  `ratings_count` int UNSIGNED NOT NULL DEFAULT '0',
  `sales_count` int UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `brand_id`, `category_id`, `warehouse_id`, `sku`, `name`, `description`, `price`, `price_before_discount`, `discount_percentage`, `stock_quantity`, `min_order_quantity`, `low_stock_threshold`, `images`, `sizes`, `colors`, `is_customizable`, `prep_time`, `status`, `rating`, `ratings_count`, `sales_count`, `created_at`, `updated_at`) VALUES
(15, 13, 54, 5, 'NOVA-DEMO-BAG', 'حقيبة قماش', 'حقيبة يومية من القطن', 300.00, NULL, 0.00, 24, 1, 5, NULL, '[\"مقاس واحد\"]', '[\"بيج\", \"أسود\"]', 0, NULL, 'active', 5.0, 1, 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(16, 13, 54, 5, 'NOVA-DEMO-POUCH', 'جراب قماش', 'جراب صغير للأغراض اليومية', 55.00, NULL, 0.00, 16, 1, 5, NULL, '[\"مقاس واحد\"]', '[\"زيتي\"]', 0, NULL, 'active', 0.0, 0, 2, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(17, 13, 56, 5, 'NOVA-DEMO-TEE', 'تيشيرت قطني', 'تيشيرت بقصة مريحة', 460.00, NULL, 0.00, 3, 1, 5, NULL, '[\"S\", \"M\", \"L\"]', '[\"أبيض\", \"أسود\"]', 0, NULL, 'active', 0.0, 0, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(18, 14, 55, 5, 'NOVA-DEMO-MUG', 'كوب خزف', 'كوب خزف بلون أزرق', 240.00, NULL, 0.00, 12, 1, 5, NULL, '[\"350 مل\"]', '[\"أزرق\"]', 0, NULL, 'active', 0.0, 0, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(19, 14, 55, 5, 'NOVA-DEMO-CANDLE', 'شمعة فانيليا', 'شمعة معطرة في وعاء زجاجي', 185.00, NULL, 0.00, 0, 1, 5, NULL, '[\"180 جم\"]', '[\"أبيض\"]', 0, NULL, 'out_of_stock', 0.0, 0, 0, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(20, 13, 54, NULL, 'يؤلا لب', 'شيسبءر', 'ٍ]برٍ]ْ~ر ٍير', 651.00, 8000.00, 50.00, 0, 1, 5, NULL, '[]', '[]', 0, NULL, 'inactive', 0.0, 0, 0, '2026-12-06 20:38:29', '2026-12-06 20:38:43');

-- --------------------------------------------------------

--
-- Table structure for table `product_reviews`
--

CREATE TABLE `product_reviews` (
  `id` bigint UNSIGNED NOT NULL,
  `product_id` bigint UNSIGNED NOT NULL,
  `customer_id` bigint UNSIGNED NOT NULL,
  `order_id` bigint UNSIGNED DEFAULT NULL,
  `rating` tinyint UNSIGNED NOT NULL,
  `comment` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `product_reviews`
--

INSERT INTO `product_reviews` (`id`, `product_id`, `customer_id`, `order_id`, `rating`, `comment`, `created_at`, `updated_at`) VALUES
(1, 15, 12, 9, 5, 'الخامة جيدة واللون مطابق للوصف.', '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `search_histories`
--

CREATE TABLE `search_histories` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED DEFAULT NULL,
  `query` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `results_count` int UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `search_histories`
--

INSERT INTO `search_histories` (`id`, `user_id`, `query`, `results_count`, `created_at`) VALUES
(5, 31, 'حقيبة قماش', 1, '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `suppliers`
--

CREATE TABLE `suppliers` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `contact_person` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `products_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `tax_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `supply_period_days` int UNSIGNED DEFAULT NULL,
  `shipments_count` int UNSIGNED NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `suppliers`
--

INSERT INTO `suppliers` (`id`, `user_id`, `contact_person`, `products_type`, `tax_number`, `supply_period_days`, `shipments_count`, `created_at`, `updated_at`) VALUES
(1, 35, 'هند حسن', 'أقمشة ومستلزمات تغليف', NULL, 7, 1, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('customer','merchant','warehouse_manager','courier','supplier','admin') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'customer',
  `account_status` enum('pending','active','suspended','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `avatar` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `governorate` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password`, `role`, `account_status`, `avatar`, `governorate`, `city`, `address`, `remember_token`, `email_verified_at`, `created_at`, `updated_at`) VALUES
(31, 'سلمى أحمد', 'customer@nova-demo.example.test', '+12025550101', '$2y$10$UzsPPukOWwpvZKmLC5NNd.4PoVEBqfkdpCSVxtP2BPIRxHWB5lYHS', 'customer', 'active', NULL, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(32, 'عمر خالد', 'admin@123.com', '+12025550102', '$2y$10$PP.WScYUEpOY5UJrft0I1e.unOG5qu1hhi8RhbxQP1nywvXVmZG5.', 'merchant', 'active', NULL, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي', NULL, NULL, '2026-11-29 22:26:32', '2026-12-05 10:21:15'),
(33, 'مريم علي', 'warehouse@nova-demo.example.test', '+12025550103', '$2y$10$UzsPPukOWwpvZKmLC5NNd.4PoVEBqfkdpCSVxtP2BPIRxHWB5lYHS', 'warehouse_manager', 'active', NULL, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(34, 'أحمد محمود', 'courier@nova-demo.example.test', '+12025550104', '$2y$10$UzsPPukOWwpvZKmLC5NNd.4PoVEBqfkdpCSVxtP2BPIRxHWB5lYHS', 'courier', 'active', NULL, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32'),
(35, 'هند حسن', 'supplier@nova-demo.example.test', '+12025550105', '$2y$10$UzsPPukOWwpvZKmLC5NNd.4PoVEBqfkdpCSVxtP2BPIRxHWB5lYHS', 'supplier', 'active', NULL, 'القاهرة', 'مدينة نصر', 'عنوان تجريبي', NULL, NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `warehouses`
--

CREATE TABLE `warehouses` (
  `id` bigint UNSIGNED NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `manager_id` bigint UNSIGNED DEFAULT NULL,
  `governorate` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `warehouses`
--

INSERT INTO `warehouses` (`id`, `name`, `manager_id`, `governorate`, `address`, `created_at`, `updated_at`) VALUES
(5, 'مخزن NŌVA التجريبي', 5, 'القاهرة', 'مدينة نصر، موقع تجريبي', '2026-11-29 22:26:32', '2026-11-29 22:26:32');

-- --------------------------------------------------------

--
-- Table structure for table `warehouse_managers`
--

CREATE TABLE `warehouse_managers` (
  `id` bigint UNSIGNED NOT NULL,
  `user_id` bigint UNSIGNED NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `hire_date` date DEFAULT NULL,
  `department` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `shift` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `admin_notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `warehouse_managers`
--

INSERT INTO `warehouse_managers` (`id`, `user_id`, `username`, `hire_date`, `department`, `shift`, `admin_notes`, `created_at`, `updated_at`) VALUES
(5, 33, 'nova-demo-warehouse', NULL, 'المخزون', 'صباحي', NULL, '2026-11-29 22:26:32', '2026-11-29 22:26:32');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `app_notifications`
--
ALTER TABLE `app_notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_notif_user` (`user_id`);

--
-- Indexes for table `brands`
--
ALTER TABLE `brands`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_brands_merchant` (`merchant_id`),
  ADD KEY `fk_brands_category` (`category_id`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_cart_customer` (`customer_id`),
  ADD KEY `fk_cart_product` (`product_id`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `slug` (`slug`);

--
-- Indexes for table `couriers`
--
ALTER TABLE `couriers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `courier_visits`
--
ALTER TABLE `courier_visits`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_cv_courier` (`courier_id`),
  ADD KEY `fk_cv_customer` (`customer_id`),
  ADD KEY `fk_cv_order` (`order_id`);

--
-- Indexes for table `customers`
--
ALTER TABLE `customers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `dashboard_order_notes`
--
ALTER TABLE `dashboard_order_notes`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_dashboard_note_order` (`order_id`),
  ADD KEY `fk_dashboard_note_author` (`author_id`);

--
-- Indexes for table `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_favorite` (`customer_id`,`product_id`),
  ADD KEY `fk_fav_product` (`product_id`);

--
-- Indexes for table `merchants`
--
ALTER TABLE `merchants`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `registration_code` (`registration_code`);

--
-- Indexes for table `merchant_supplier_transactions`
--
ALTER TABLE `merchant_supplier_transactions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_mst_merchant` (`merchant_id`),
  ADD KEY `fk_mst_supplier` (`supplier_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `order_number` (`order_number`),
  ADD KEY `fk_orders_customer` (`customer_id`),
  ADD KEY `fk_orders_merchant` (`merchant_id`),
  ADD KEY `fk_orders_courier` (`courier_id`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_oi_order` (`order_id`),
  ADD KEY `fk_oi_product` (`product_id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_payments_order` (`order_id`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sku` (`sku`),
  ADD KEY `fk_products_brand` (`brand_id`),
  ADD KEY `fk_products_category` (`category_id`),
  ADD KEY `fk_products_warehouse` (`warehouse_id`);

--
-- Indexes for table `product_reviews`
--
ALTER TABLE `product_reviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_rev_product` (`product_id`),
  ADD KEY `fk_rev_customer` (`customer_id`),
  ADD KEY `fk_rev_order` (`order_id`);

--
-- Indexes for table `search_histories`
--
ALTER TABLE `search_histories`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_sh_user` (`user_id`);

--
-- Indexes for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `phone` (`phone`);

--
-- Indexes for table `warehouses`
--
ALTER TABLE `warehouses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_warehouse_manager` (`manager_id`);

--
-- Indexes for table `warehouse_managers`
--
ALTER TABLE `warehouse_managers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `app_notifications`
--
ALTER TABLE `app_notifications`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `brands`
--
ALTER TABLE `brands`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=57;

--
-- AUTO_INCREMENT for table `couriers`
--
ALTER TABLE `couriers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `courier_visits`
--
ALTER TABLE `courier_visits`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `customers`
--
ALTER TABLE `customers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT for table `dashboard_order_notes`
--
ALTER TABLE `dashboard_order_notes`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `favorites`
--
ALTER TABLE `favorites`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `merchants`
--
ALTER TABLE `merchants`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `merchant_supplier_transactions`
--
ALTER TABLE `merchant_supplier_transactions`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=15;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `product_reviews`
--
ALTER TABLE `product_reviews`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `search_histories`
--
ALTER TABLE `search_histories`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `suppliers`
--
ALTER TABLE `suppliers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=37;

--
-- AUTO_INCREMENT for table `warehouses`
--
ALTER TABLE `warehouses`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `warehouse_managers`
--
ALTER TABLE `warehouse_managers`
  MODIFY `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `app_notifications`
--
ALTER TABLE `app_notifications`
  ADD CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `brands`
--
ALTER TABLE `brands`
  ADD CONSTRAINT `fk_brands_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_brands_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `fk_cart_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cart_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `couriers`
--
ALTER TABLE `couriers`
  ADD CONSTRAINT `fk_couriers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `courier_visits`
--
ALTER TABLE `courier_visits`
  ADD CONSTRAINT `fk_cv_courier` FOREIGN KEY (`courier_id`) REFERENCES `couriers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cv_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_cv_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `customers`
--
ALTER TABLE `customers`
  ADD CONSTRAINT `fk_customers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `dashboard_order_notes`
--
ALTER TABLE `dashboard_order_notes`
  ADD CONSTRAINT `fk_dashboard_note_author` FOREIGN KEY (`author_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_dashboard_note_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `fk_fav_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_fav_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `merchants`
--
ALTER TABLE `merchants`
  ADD CONSTRAINT `fk_merchants_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `merchant_supplier_transactions`
--
ALTER TABLE `merchant_supplier_transactions`
  ADD CONSTRAINT `fk_mst_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_mst_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_courier` FOREIGN KEY (`courier_id`) REFERENCES `couriers` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_orders_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_orders_merchant` FOREIGN KEY (`merchant_id`) REFERENCES `merchants` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_oi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE RESTRICT;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `fk_payments_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `fk_products_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_products_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `product_reviews`
--
ALTER TABLE `product_reviews`
  ADD CONSTRAINT `fk_rev_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_rev_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_rev_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `search_histories`
--
ALTER TABLE `search_histories`
  ADD CONSTRAINT `fk_sh_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `suppliers`
--
ALTER TABLE `suppliers`
  ADD CONSTRAINT `fk_suppliers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `warehouses`
--
ALTER TABLE `warehouses`
  ADD CONSTRAINT `fk_warehouse_manager` FOREIGN KEY (`manager_id`) REFERENCES `warehouse_managers` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `warehouse_managers`
--
ALTER TABLE `warehouse_managers`
  ADD CONSTRAINT `fk_wm_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
