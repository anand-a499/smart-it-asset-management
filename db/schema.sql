-- db/schema.sql  (MySQL 8.0.16+)
CREATE DATABASE IF NOT EXISTS payassured_itam
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE payassured_itam;
SET time_zone = '+05:30';  -- IST

DROP TABLE IF EXISTS assets;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS employees;

CREATE TABLE employees (
    id                INT AUTO_INCREMENT PRIMARY KEY,
    employee_id       VARCHAR(50)  NOT NULL,
    employee_name     VARCHAR(120) NOT NULL,
    email             VARCHAR(255) NOT NULL,
    department        VARCHAR(100) NOT NULL,
    employment_status VARCHAR(10)  NOT NULL DEFAULT 'Active',
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_employees_employee_id UNIQUE (employee_id),
    CONSTRAINT uq_employees_email       UNIQUE (email),
    CONSTRAINT chk_employees_status CHECK (employment_status IN ('Active', 'Inactive'))
) ENGINE=InnoDB;

CREATE TABLE assets (
    id                   INT AUTO_INCREMENT PRIMARY KEY,
    asset_code           VARCHAR(50)   NOT NULL,
    asset_name           VARCHAR(150)  NOT NULL,
    asset_category       VARCHAR(30)   NOT NULL,
    brand                VARCHAR(100)  NOT NULL,
    model                VARCHAR(100)  NOT NULL,
    serial_number        VARCHAR(100)  NOT NULL,
    purchase_date        DATE          NOT NULL,
    purchase_price       DECIMAL(12,2) NOT NULL,
    warranty_expiry_date DATE          NOT NULL,
    asset_status         VARCHAR(20)   NOT NULL DEFAULT 'Available',
    assigned_employee_id INT NULL,
    notes                TEXT NULL,
    created_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at           DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_assets_asset_code UNIQUE (asset_code),
    CONSTRAINT fk_assets_employee FOREIGN KEY (assigned_employee_id) REFERENCES employees(id),
    CONSTRAINT chk_assets_category CHECK (asset_category IN
        ('Laptop','Desktop','Mobile Phone','Monitor','Networking Equipment','Accessories','Other')),
    CONSTRAINT chk_assets_status CHECK (asset_status IN
        ('Available','Assigned','Under Maintenance','Retired')),
    CONSTRAINT chk_assets_price CHECK (purchase_price > 0),
    CONSTRAINT chk_assets_warranty CHECK (warranty_expiry_date >= purchase_date),
    -- an asset is 'Assigned' if and only if it has an employee
    CONSTRAINT chk_assets_assignment CHECK ((asset_status = 'Assigned') = (assigned_employee_id IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE subscriptions (
    id                      INT AUTO_INCREMENT PRIMARY KEY,
    subscription_name       VARCHAR(150)  NOT NULL,
    service_provider        VARCHAR(150)  NOT NULL,
    subscription_category   VARCHAR(30)   NOT NULL,
    subscription_cost       DECIMAL(12,2) NOT NULL,
    billing_cycle           VARCHAR(15)   NOT NULL,
    subscription_start_date DATE          NOT NULL,
    next_renewal_date       DATE          NOT NULL,
    total_licenses          INT           NOT NULL,
    used_licenses           INT           NOT NULL DEFAULT 0,
    subscription_status     VARCHAR(10)   NOT NULL DEFAULT 'Active',
    auto_renewal            BOOLEAN       NOT NULL DEFAULT FALSE,
    notes                   TEXT NULL,
    created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_subs_category CHECK (subscription_category IN
        ('Productivity Software','Cloud Infrastructure','Artificial Intelligence','Developer Tools',
         'Security','Domain and Hosting','Communication','Other')),
    CONSTRAINT chk_subs_cost     CHECK (subscription_cost > 0),
    CONSTRAINT chk_subs_cycle    CHECK (billing_cycle IN ('Monthly','Quarterly','Half-Yearly','Yearly')),
    CONSTRAINT chk_subs_status   CHECK (subscription_status IN ('Active','Expired','Cancelled')),
    CONSTRAINT chk_subs_total    CHECK (total_licenses > 0),
    CONSTRAINT chk_subs_used     CHECK (used_licenses >= 0 AND used_licenses <= total_licenses),
    CONSTRAINT chk_subs_dates    CHECK (next_renewal_date >= subscription_start_date)
) ENGINE=InnoDB;

-- Indexes for frequently filtered/sorted columns
-- (the foreign key on assets.assigned_employee_id already creates its own index)
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_assets_category  ON assets(asset_category);
CREATE INDEX idx_assets_status    ON assets(asset_status);
CREATE INDEX idx_assets_warranty  ON assets(warranty_expiry_date);
CREATE INDEX idx_assets_serial    ON assets(serial_number);
CREATE INDEX idx_subs_status      ON subscriptions(subscription_status);
CREATE INDEX idx_subs_cycle       ON subscriptions(billing_cycle);
CREATE INDEX idx_subs_renewal     ON subscriptions(next_renewal_date);