-- Target Logger Database Setup
-- Run this script in your MySQL client to create the database

-- Create database
CREATE DATABASE IF NOT EXISTS target_logger;
USE target_logger;

-- Create tables (these will be created automatically by the application)
-- This script is for reference only and includes all tables including audit logging

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  sso_id VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Programs table
CREATE TABLE IF NOT EXISTS programs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Procedures table
CREATE TABLE IF NOT EXISTS procedures (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Years table
CREATE TABLE IF NOT EXISTS years (
  id INT AUTO_INCREMENT PRIMARY KEY,
  academic_year VARCHAR(9) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Targets table
CREATE TABLE IF NOT EXISTS targets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  program_id INT NOT NULL,
  procedure_id INT NOT NULL,
  year_id INT NOT NULL,
  target_number INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE,
  FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
  FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE CASCADE,
  UNIQUE KEY unique_target (program_id, procedure_id, year_id)
);

-- Audit Log table
CREATE TABLE IF NOT EXISTS audit_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  user_id INT,
  username VARCHAR(255),
  action ENUM('CREATE', 'UPDATE', 'DELETE') NOT NULL,
  object_type ENUM('target', 'program', 'procedure', 'academic_year', 'user') NOT NULL,
  object_id INT,
  old_values JSON,
  new_values JSON,
  details TEXT,
  INDEX idx_timestamp (timestamp),
  INDEX idx_user (user_id),
  INDEX idx_object (object_type, object_id)
);

-- Insert sample data (optional)
INSERT IGNORE INTO programs (name) VALUES 
('Cardiology Residency'),
('Emergency Medicine Residency'),
('Internal Medicine Residency');

INSERT IGNORE INTO procedures (name) VALUES 
('Cardiac Catheterization'),
('Echocardiogram'),
('Chest X-Ray'),
('Blood Test');

INSERT IGNORE INTO years (academic_year) VALUES 
('2022-2023'),
('2023-2024'),
('2024-2025');

-- Note: The default admin user will be created automatically when the application starts
-- Name: Admin User, SSO ID: admin

-- Audit Logging:
-- The audit_log table tracks all CREATE, UPDATE, and DELETE operations on:
-- - targets, programs, procedures, academic_years, and users
-- - Each entry includes the user who performed the action, timestamp, and details
-- - Old and new values are stored as JSON for tracking changes
