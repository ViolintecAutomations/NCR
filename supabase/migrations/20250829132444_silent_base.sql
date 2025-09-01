-- NCR Data Entry System Database Schema

-- Create database
CREATE DATABASE IF NOT EXISTS ncr_system;
USE ncr_system;

-- Users table for authentication
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email)
);

-- NCR Records table
CREATE TABLE IF NOT EXISTS ncr_records (
    id VARCHAR(36) PRIMARY KEY DEFAULT (UUID()),
    ncr_number VARCHAR(50) UNIQUE NOT NULL,
    unit_number INT NOT NULL,
    date_entry DATE NOT NULL,
    nc_source ENUM('In House', 'Supplier', 'Customer') NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    part_no VARCHAR(100) NOT NULL,
    drawing_no VARCHAR(100) NOT NULL,
    part_name VARCHAR(255) NOT NULL,
    violin_part_no VARCHAR(100) NOT NULL,
    route_card_grn VARCHAR(100),
    nc_description TEXT NOT NULL,
    nc_qty INT NOT NULL,
    total_qty INT NOT NULL,
    operation_no INT NOT NULL,
    machine_no VARCHAR(50),
    operator_supplier VARCHAR(255),
    inspector VARCHAR(255),
    shift ENUM('I', 'II', 'III'),
    operator_name VARCHAR(255),
    rca_date DATE,
    disposition TEXT,
    action_points TEXT,
    responsibility VARCHAR(255),
    target_date DATE,
    remarks TEXT,
    created_by VARCHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id),
    INDEX idx_unit_date (unit_number, date_entry),
    INDEX idx_ncr_number (ncr_number),
    INDEX idx_created_by (created_by)
);

-- NCR Sequences table for auto-generating NCR numbers
CREATE TABLE IF NOT EXISTS ncr_sequences (
    unit_number INT NOT NULL,
    year INT NOT NULL,
    month INT NOT NULL,
    last_sequence INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (unit_number, year, month)
);

-- Insert default admin user (password: admin123)
INSERT IGNORE INTO users (id, email, password_hash, name) VALUES 
('admin-user-id', 'admin@violintec.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBdXzgVLvxgfUy', 'Admin User');