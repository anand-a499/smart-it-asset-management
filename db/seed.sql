-- db/seed.sql  (MySQL). Run AFTER schema.sql. All data is fictional.
USE payassured_itam;
SET time_zone = '+05:30';
SET @today = DATE(UTC_TIMESTAMP() + INTERVAL 330 MINUTE);  -- today's date in IST

-- ---------- EMPLOYEES (5) ----------
INSERT INTO employees (employee_id, employee_name, email, department, employment_status) VALUES
('EMP001', 'Aarav Sharma', 'aarav.sharma@example.com', 'Engineering', 'Active'),
('EMP002', 'Diya Patel',   'diya.patel@example.com',   'Engineering', 'Active'),
('EMP003', 'Rohan Mehta',  'rohan.mehta@example.com',  'Sales',       'Active'),
('EMP004', 'Ananya Iyer',  'ananya.iyer@example.com',  'Finance',     'Active'),
('EMP005', 'Karthik Nair', 'karthik.nair@example.com', 'HR',          'Inactive');

-- ---------- ASSETS (10) ----------
INSERT INTO assets
(asset_code, asset_name, asset_category, brand, model, serial_number,
 purchase_date, purchase_price, warranty_expiry_date, asset_status, assigned_employee_id, notes) VALUES
('AST-001', 'MacBook Pro 14"', 'Laptop', 'Apple', 'MacBook Pro M3', 'SN-APL-0001',
 '2024-03-10', 189900.00, '2027-03-09', 'Assigned',
 (SELECT id FROM employees WHERE employee_id = 'EMP001'), 'Lead developer machine'),
('AST-002', 'Dell Latitude 5440', 'Laptop', 'Dell', 'Latitude 5440', 'SN-DEL-0002',
 '2024-06-15', 85000.00, '2027-06-14', 'Assigned',
 (SELECT id FROM employees WHERE employee_id = 'EMP002'), NULL),
('AST-003', 'Lenovo ThinkPad E14', 'Laptop', 'Lenovo', 'ThinkPad E14 Gen 5', 'SN-LEN-0003',
 '2025-01-20', 72000.00, '2028-01-19', 'Available', NULL, 'Spare laptop'),
('AST-004', 'Dell OptiPlex Desktop', 'Desktop', 'Dell', 'OptiPlex 7010', 'SN-DEL-0004',
 '2023-12-26', 64000.00, DATE_ADD(@today, INTERVAL 12 DAY), 'Available', NULL, 'Warranty expiring soon'),
('AST-005', 'iPhone 14', 'Mobile Phone', 'Apple', 'iPhone 14 128GB', 'SN-APL-0005',
 '2023-09-25', 69900.00, '2027-09-24', 'Assigned',
 (SELECT id FROM employees WHERE employee_id = 'EMP003'), 'Sales team phone'),
('AST-006', 'Dell UltraSharp 27" Monitor', 'Monitor', 'Dell', 'U2723QE', 'SN-DEL-0006',
 '2023-12-10', 45000.00, DATE_ADD(@today, INTERVAL 25 DAY), 'Available', NULL, NULL),
('AST-007', 'Cisco Office Router', 'Networking Equipment', 'Cisco', 'ISR 1100', 'SN-CIS-0007',
 '2022-08-05', 55000.00, '2027-08-04', 'Under Maintenance', NULL, 'Sent for firmware repair'),
('AST-008', 'Logitech MX Keys Keyboard', 'Accessories', 'Logitech', 'MX Keys', 'SN-LOG-0008',
 '2025-02-14', 11500.00, '2027-02-13', 'Available', NULL, NULL),
('AST-009', 'HP LaserJet Printer', 'Other', 'HP', 'LaserJet Pro M404', 'SN-HP-0009',
 '2019-05-01', 28000.00, '2022-04-30', 'Retired', NULL, 'Retired, out of warranty'),
('AST-010', 'Samsung Galaxy S23', 'Mobile Phone', 'Samsung', 'Galaxy S23', 'SN-SAM-0010',
 '2024-02-12', 62000.00, '2027-02-11', 'Assigned',
 (SELECT id FROM employees WHERE employee_id = 'EMP004'), NULL);

-- ---------- SUBSCRIPTIONS (8) ----------
INSERT INTO subscriptions
(subscription_name, service_provider, subscription_category, subscription_cost, billing_cycle,
 subscription_start_date, next_renewal_date, total_licenses, used_licenses,
 subscription_status, auto_renewal, notes) VALUES
('Google Workspace', 'Google', 'Productivity Software', 10000.00, 'Monthly',
 '2025-01-15', DATE_ADD(@today, INTERVAL 5 DAY), 50, 45, 'Active', TRUE, 'Company email and docs'),
('GitHub Team', 'GitHub', 'Developer Tools', 24000.00, 'Yearly',
 '2025-12-30', DATE_ADD(@today, INTERVAL 20 DAY), 20, 8, 'Active', TRUE, 'Low utilization'),
('AWS Cloud Hosting', 'Amazon Web Services', 'Cloud Infrastructure', 30000.00, 'Quarterly',
 '2025-06-01', DATE_ADD(@today, INTERVAL 40 DAY), 10, 10, 'Active', FALSE, NULL),
('OpenAI API', 'OpenAI', 'Artificial Intelligence', 15000.00, 'Monthly',
 '2025-08-01', DATE_ADD(@today, INTERVAL 8 DAY), 5, 2, 'Active', TRUE, 'Used for internal AI tooling'),
('Slack Business+', 'Slack', 'Communication', 36000.00, 'Half-Yearly',
 '2025-10-01', DATE_ADD(@today, INTERVAL 60 DAY), 40, 18, 'Active', FALSE, 'Utilization below 50%'),
('Company Domain', 'GoDaddy', 'Domain and Hosting', 1500.00, 'Yearly',
 '2024-03-15', DATE_ADD(@today, INTERVAL 90 DAY), 1, 1, 'Active', TRUE, NULL),
('1Password Business', '1Password', 'Security', 12000.00, 'Quarterly',
 '2025-09-01', DATE_ADD(@today, INTERVAL 25 DAY), 25, 24, 'Active', TRUE, NULL),
('Jira Software', 'Atlassian', 'Other', 9000.00, 'Monthly',
 '2025-03-10', '2026-09-10', 30, 0, 'Cancelled', FALSE, 'Cancelled, must be excluded from expenses');