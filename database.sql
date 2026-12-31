-- =====================================================================
-- Atraxix Rehabilitation Center - MySQL Database Schema
-- Compatible with MySQL 5.7+ / 8.0+ and MariaDB 10.3+ (XAMPP / Laragon)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `atraxix_rehab`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `atraxix_rehab`;

-- 1. Clinicians / Users Table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `role` VARCHAR(80) NOT NULL DEFAULT 'Clinician',
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Patients Table (Standard indexed columns + JSON custom_data for dynamic fields)
CREATE TABLE IF NOT EXISTS `patients` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `initials` VARCHAR(8) NOT NULL DEFAULT 'P',
  `phone` VARCHAR(40) NOT NULL DEFAULT '',
  `program` VARCHAR(100) NOT NULL DEFAULT 'Mental Health',
  `risk` VARCHAR(40) NOT NULL DEFAULT 'Medium',
  `status` VARCHAR(40) NOT NULL DEFAULT 'Active',
  `last_visit` VARCHAR(40) NOT NULL DEFAULT 'Today',
  `email` VARCHAR(160) NOT NULL DEFAULT '',
  `emergency` VARCHAR(180) NOT NULL DEFAULT '',
  `address` VARCHAR(255) NOT NULL DEFAULT '',
  `visit_reason` TEXT NULL,
  `diagnosis` VARCHAR(255) NOT NULL DEFAULT 'Unspecified',
  `next_appointment` VARCHAR(40) NOT NULL DEFAULT '',
  `substance_used` VARCHAR(160) NOT NULL DEFAULT '',
  `current_medications` VARCHAR(255) NOT NULL DEFAULT '',
  `notes` TEXT NULL,
  `custom_data` LONGTEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_patients_program` (`program`),
  KEY `idx_patients_status` (`status`),
  KEY `idx_patients_risk` (`risk`),
  KEY `idx_patients_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Appointments Table
CREATE TABLE IF NOT EXISTS `appointments` (
  `id` VARCHAR(40) NOT NULL,
  `patient_id` VARCHAR(32) NOT NULL,
  `patient_name` VARCHAR(160) NOT NULL,
  `type` VARCHAR(80) NOT NULL DEFAULT 'Follow-up Session',
  `appt_date` DATE NOT NULL,
  `appt_time` VARCHAR(16) NOT NULL DEFAULT '09:00',
  `provider` VARCHAR(120) NOT NULL DEFAULT 'Admin',
  `status` VARCHAR(40) NOT NULL DEFAULT 'Confirmed',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_appt_date` (`appt_date`),
  KEY `idx_appt_patient` (`patient_id`),
  CONSTRAINT `fk_appointments_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Treatment Plans Table
CREATE TABLE IF NOT EXISTS `treatment_plans` (
  `id` VARCHAR(40) NOT NULL,
  `patient_id` VARCHAR(32) NOT NULL,
  `patient_name` VARCHAR(160) NOT NULL,
  `program` VARCHAR(100) NOT NULL DEFAULT 'Addiction Treatment',
  `start_date` VARCHAR(20) NOT NULL DEFAULT '',
  `review_date` VARCHAR(20) NOT NULL DEFAULT '',
  `goals` TEXT NULL,
  `interventions` TEXT NULL,
  `progress` TINYINT UNSIGNED NOT NULL DEFAULT 35,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tp_patient` (`patient_id`),
  CONSTRAINT `fk_treatment_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Audit Logs Table
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `patient_id` VARCHAR(32) NOT NULL,
  `action_name` VARCHAR(100) NOT NULL,
  `detail` VARCHAR(255) NOT NULL DEFAULT '',
  `performed_by` VARCHAR(120) NOT NULL DEFAULT 'Admin',
  `created_at_label` VARCHAR(60) NOT NULL DEFAULT '',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_patient` (`patient_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Dynamic Custom Fields Schema Table
CREATE TABLE IF NOT EXISTS `custom_fields` (
  `field_key` VARCHAR(64) NOT NULL,
  `label` VARCHAR(120) NOT NULL,
  `field_type` VARCHAR(24) NOT NULL DEFAULT 'text',
  `section_id` VARCHAR(32) NOT NULL DEFAULT 'quick',
  `placeholder` VARCHAR(160) NOT NULL DEFAULT '',
  `options_json` TEXT NULL,
  `is_required` TINYINT(1) NOT NULL DEFAULT 0,
  `full_width` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`field_key`),
  KEY `idx_fields_order` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Patient Flow History Table (for Dashboard Chart)
CREATE TABLE IF NOT EXISTS `flow_history` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `patient_count` INT NOT NULL DEFAULT 0,
  `recorded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Patient Files Table (Metadata for Photos & Private Documents)
CREATE TABLE IF NOT EXISTS `patient_files` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `patient_id` VARCHAR(32) NOT NULL,
  `file_category` VARCHAR(32) NOT NULL DEFAULT 'document',
  `file_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(120) NOT NULL DEFAULT 'application/octet-stream',
  `file_size` INT UNSIGNED NOT NULL DEFAULT 0,
  `uploaded_by` VARCHAR(120) NOT NULL DEFAULT 'Admin',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pf_patient` (`patient_id`),
  KEY `idx_pf_category` (`file_category`),
  CONSTRAINT `fk_patient_files_patient`
    FOREIGN KEY (`patient_id`) REFERENCES `patients` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Patient File Binary Chunks Table (Stored inside MySQL DB)
CREATE TABLE IF NOT EXISTS `patient_file_chunks` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `file_id` INT UNSIGNED NOT NULL,
  `chunk_index` INT UNSIGNED NOT NULL DEFAULT 0,
  `chunk_data` MEDIUMBLOB NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pfc_file` (`file_id`, `chunk_index`),
  CONSTRAINT `fk_patient_file_chunks_file`
    FOREIGN KEY (`file_id`) REFERENCES `patient_files` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Default Patient Form Fields
INSERT IGNORE INTO `custom_fields`
  (`field_key`, `label`, `field_type`, `section_id`, `placeholder`, `options_json`, `is_required`, `full_width`, `sort_order`)
VALUES
  ('name', 'Full Name', 'text', 'quick', 'e.g., Mohamed Ahmed', '[]', 1, 0, 1),
  ('dateOfBirth', 'Date of Birth', 'date', 'quick', '', '[]', 0, 0, 2),
  ('phone', 'Phone Number', 'tel', 'quick', '05xxxxxxxx', '[]', 0, 0, 3),
  ('program', 'Program Type', 'select', 'quick', 'Select Program', '["Addiction Treatment","Mental Health","Aftercare"]', 0, 0, 4),
  ('risk', 'Risk Level', 'select', 'quick', 'Select Risk Level', '["Medium","Low","High"]', 0, 0, 5),
  ('email', 'Email Address', 'email', 'contact', 'name@example.com', '[]', 0, 0, 6),
  ('emergency', 'Emergency Contact', 'text', 'contact', 'Contact name and phone', '[]', 0, 0, 7),
  ('address', 'Address', 'text', 'contact', 'Street, City', '[]', 0, 1, 8),
  ('visitReason', 'Reason for Visit', 'textarea', 'evaluation', 'Describe reason for visit', '[]', 0, 1, 9),
  ('diagnosis', 'Expected Diagnosis', 'text', 'evaluation', 'Primary diagnosis', '[]', 0, 0, 10),
  ('nextAppointment', 'Next Appointment', 'date', 'evaluation', '', '[]', 0, 0, 11),
  ('substanceUsed', 'Substance Used', 'text', 'history', 'Specify substance if any', '[]', 0, 0, 12),
  ('currentMedications', 'Current Medications', 'text', 'history', 'List current medications', '[]', 0, 0, 13),
  ('notes', 'Notes', 'textarea', 'history', 'Additional clinical notes', '[]', 0, 1, 14);

-- Note: Default accounts (admin / dr.andi) are created automatically
-- with secure bcrypt hashes on first visit to install.php or login.php.
