-- ============================================
-- TENANT DASHBOARD - DATABASE SCHEMA
-- Run this file in MySQL Workbench or terminal
-- mysql -u root -p tenant_dashboard < schema.sql
-- ============================================

CREATE DATABASE IF NOT EXISTS tenant_dashboard;
USE tenant_dashboard;

-- ============ TENANTS TABLE ============
CREATE TABLE IF NOT EXISTS tenants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,           -- bcrypt hashed
  phone VARCHAR(20),
  room_number VARCHAR(20) NOT NULL,
  pg_name VARCHAR(100) NOT NULL,
  floor VARCHAR(50),
  move_in_date DATE,
  lease_end_date DATE,
  reward_points INT DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============ RENT TABLE ============
CREATE TABLE IF NOT EXISTS rent (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  month VARCHAR(20) NOT NULL,               -- e.g. "Feb 2026"
  year INT NOT NULL,
  month_number INT NOT NULL,                -- 1-12
  base_amount DECIMAL(10,2) NOT NULL,
  maintenance_charge DECIMAL(10,2) DEFAULT 0,
  other_charges DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL,
  due_date DATE NOT NULL,
  status ENUM('pending', 'paid', 'late', 'partial') DEFAULT 'pending',
  paid_amount DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- ============ PAYMENTS TABLE ============
CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tenant_id INT NOT NULL,
  rent_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('upi', 'card', 'wallet', 'cash', 'bank_transfer') NOT NULL,
  transaction_id VARCHAR(100) UNIQUE,
  payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('success', 'failed', 'pending') DEFAULT 'pending',
  receipt_number VARCHAR(50) UNIQUE,
  notes TEXT,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
  FOREIGN KEY (rent_id) REFERENCES rent(id) ON DELETE CASCADE
);

-- ============ EXPENSES TABLE (Roommate splits) ============
CREATE TABLE IF NOT EXISTS expenses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  created_by INT NOT NULL,                  -- tenant_id who added it
  room_number VARCHAR(20) NOT NULL,         -- shared among same room
  expense_date DATE NOT NULL,
  status ENUM('pending', 'partial', 'paid') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES tenants(id) ON DELETE CASCADE
);

-- ============ EXPENSE SPLITS TABLE ============
CREATE TABLE IF NOT EXISTS expense_splits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  expense_id INT NOT NULL,
  tenant_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending', 'paid') DEFAULT 'pending',
  paid_at TIMESTAMP NULL,
  FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
  FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

-- ============ SAMPLE DATA ============

-- Insert sample tenant (password = "password123" bcrypt hashed)
INSERT INTO tenants (name, email, password, phone, room_number, pg_name, floor, move_in_date, lease_end_date, reward_points)
VALUES (
  'Aisha Khan',
  'aisha@example.com',
  '$2a$10$rQnM9F3B5K8mP2xL7vY4eOZJHjKlMnOpQrStUvWxYzAbCdEfGhIj',
  '+91 9876543210',
  'G-101',
  'LaES1 PG',
  'Ground Floor',
  '2025-06-01',
  '2026-05-31',
  120
);

-- Insert rent records for Aisha (tenant_id = 1)
INSERT INTO rent (tenant_id, month, year, month_number, base_amount, maintenance_charge, other_charges, total_amount, due_date, status, paid_amount) VALUES
(1, 'Feb 2026', 2026, 2, 5500.00, 500.00, 500.00, 6500.00, '2026-02-05', 'paid',    6500.00),
(1, 'Jan 2026', 2026, 1, 5500.00, 500.00, 500.00, 6500.00, '2026-01-05', 'paid',    6500.00),
(1, 'Dec 2025', 2025, 12, 5500.00, 500.00, 500.00, 6500.00, '2025-12-05', 'late',   6500.00),
(1, 'Nov 2025', 2025, 11, 5500.00, 500.00, 500.00, 6500.00, '2025-11-05', 'paid',   6500.00),
(1, 'Mar 2026', 2026, 3, 5500.00, 500.00, 500.00, 6500.00, '2026-03-05', 'pending', 0.00);

-- Insert payment records
INSERT INTO payments (tenant_id, rent_id, amount, payment_method, transaction_id, payment_date, status, receipt_number) VALUES
(1, 1, 6500.00, 'upi',  'TXN2026020401', '2026-02-04 10:30:00', 'success', 'RCP-2026-001'),
(1, 2, 6500.00, 'card', 'TXN2026010201', '2026-01-02 09:15:00', 'success', 'RCP-2026-002'),
(1, 3, 6500.00, 'upi',  'TXN2025122301', '2025-12-23 14:00:00', 'success', 'RCP-2025-003'),
(1, 4, 6500.00, 'upi',  'TXN2025110301', '2025-11-03 11:00:00', 'success', 'RCP-2025-004');

-- Insert expenses
INSERT INTO expenses (title, total_amount, created_by, room_number, expense_date, status) VALUES
('Electricity', 1200.00, 1, 'G-101', '2026-02-03', 'paid'),
('Wi-Fi',       600.00,  1, 'G-101', '2026-02-03', 'pending'),
('Groceries',   900.00,  1, 'G-101', '2026-02-05', 'partial');

-- Insert expense splits (3 roommates each)
INSERT INTO expense_splits (expense_id, tenant_id, amount, status, paid_at) VALUES
(1, 1, 400.00, 'paid', '2026-02-04'),
(2, 1, 200.00, 'pending', NULL),
(3, 1, 300.00, 'pending', NULL);
