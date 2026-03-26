CREATE DATABASE pg_management;
USE pg_management;

/* ================================
   APPROVED PG TABLE (MUST COME FIRST)
   ================================ */
CREATE TABLE approved_pgs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_register_no VARCHAR(50) UNIQUE NOT NULL,
    pg_name VARCHAR(150) NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

/* ================================
   ADMIN TABLE
   ================================ */
CREATE TABLE admins (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    pg_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_admin_pg
        FOREIGN KEY (pg_id)
        REFERENCES approved_pgs(id)
        ON DELETE SET NULL
);

/* ================================
   PG TABLE
   ================================ */
CREATE TABLE pgs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    pg_name VARCHAR(150) NOT NULL,
    address TEXT NOT NULL,
    city VARCHAR(100),
    total_rooms INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

/* ================================
   ROOMS TABLE
   ================================ */
CREATE TABLE rooms (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    room_no VARCHAR(10) NOT NULL,
    floor VARCHAR(50),
    bed_type ENUM('Single','Double','Triple') NOT NULL,
    capacity INT NOT NULL,
    current_occupancy INT DEFAULT 0,
    status ENUM('available','partial','full') DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_room (pg_id, room_no),
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE
);

/* ================================
   TENANTS TABLE
   ================================ */
CREATE TABLE tenants (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    room_id INT NULL,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    father_name VARCHAR(100),
    father_phone VARCHAR(15),
    mother_name VARCHAR(100),
    mother_phone VARCHAR(15),
    rent_amount DECIMAL(10,2) DEFAULT 0,
    status ENUM('active','vacated') DEFAULT 'active',
    check_in_date DATE,
    check_out_date DATE,
    due_day INT DEFAULT 5,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
);

/* ================================
   TENANT STAY HISTORY TABLE
   ================================ */
CREATE TABLE tenant_stay_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    room_id INT,
    check_in DATE,
    check_out DATE,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
);

/* ================================
   RENT CONFIGURATION TABLE
   ================================ */
CREATE TABLE rent (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    bed_type ENUM('Single','Double','Triple') NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_rent (pg_id, bed_type),
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE
);

/* ================================
   PAYMENTS TABLE
   ================================ */
CREATE TABLE payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    month DATE NOT NULL,
    status ENUM('paid','pending','overdue') DEFAULT 'pending',
    payment_date DATE,
    due_date DATE,
    payment_method VARCHAR(50) DEFAULT 'upi',
    transaction_id VARCHAR(100),
    receipt_number VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_tenant_month (tenant_id, month),
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

/* ================================
   COMPLAINTS TABLE
   ================================ */
CREATE TABLE complaints (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    title VARCHAR(150),
    description TEXT,
    category VARCHAR(100),
    priority ENUM('high','medium','low') DEFAULT 'low',
    status ENUM('open','in_progress','overdue','resolved') DEFAULT 'open',
    image_url VARCHAR(255),
    admin_response TEXT,
    due_date DATE,
    resolved_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

/* ================================
   OTP TABLES
   ================================ */
CREATE TABLE tenant_otp (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tenant_id INT NOT NULL,
    otp VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

CREATE TABLE admin_otp (
    id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT NOT NULL,
    otp VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

/* ================================
   EXPENSES TABLE
   ================================ */
CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    created_by INT NOT NULL,
    room_id INT NOT NULL,
    expense_date DATE NOT NULL,
    status ENUM('pending','partial','settled') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES tenants(id) ON DELETE CASCADE,
    FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
);

/* ================================
   EXPENSE SPLITS TABLE
   ================================ */
CREATE TABLE expense_splits (
    id INT AUTO_INCREMENT PRIMARY KEY,
    expense_id INT NOT NULL,
    tenant_id INT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending','paid') DEFAULT 'pending',
    paid_at TIMESTAMP NULL,
    UNIQUE KEY unique_expense_tenant (expense_id, tenant_id),
    FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
    FOREIGN KEY (tenant_id) REFERENCES tenants(id) ON DELETE CASCADE
);

/* ================================
   INDEXES FOR PERFORMANCE
   ================================ */
CREATE INDEX idx_rooms_pg ON rooms(pg_id);
CREATE INDEX idx_tenants_pg ON tenants(pg_id);
CREATE INDEX idx_payments_tenant ON payments(tenant_id);
CREATE INDEX idx_complaints_tenant ON complaints(tenant_id);
CREATE TABLE IF NOT EXISTS notices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pg_id INT NOT NULL,
    admin_id INT NOT NULL,
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('general', 'rent', 'maintenance', 'urgent') DEFAULT 'general',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

-- ============================================================
-- MESSAGES TABLE
-- Tenant ↔ Admin or Tenant ↔ Tenant chat
-- room_id = NULL means it's a direct message
-- ============================================================
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    sender_type ENUM('tenant', 'admin') NOT NULL,
    receiver_id INT,
    receiver_type ENUM('tenant', 'admin') NULL,
    pg_id INT NOT NULL,
    room_id INT NULL,               -- if set, it's a room group chat
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pg_id) REFERENCES pgs(id) ON DELETE CASCADE
);

-- Test notice from admin
INSERT INTO notices (pg_id, admin_id, title, message, type)
VALUES 
(1, 1, 'Water Supply Interruption', 'Water supply will be off on March 6 from 10AM to 2PM for maintenance.', 'urgent'),
(1, 1, 'March Rent Reminder', 'Please pay your March rent before March 5 to avoid late fees.', 'rent'),
(1, 1, 'Welcome to Livexa PG!', 'We hope you are comfortable. Reach out for any issues.', 'general');