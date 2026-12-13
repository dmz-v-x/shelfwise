-- =====================================================================
-- ShelfWise: databases and service accounts
-- Run as root (or another admin) ONCE.
--
-- Microservice rule: each service owns its own database. No service
-- reads another service's tables directly; they talk over HTTP instead.
-- That's why there are 4 databases and 4 MySQL users, and each user can
-- only touch its own database (least privilege).
--
-- DEV-ONLY PASSWORDS. These are fine on your laptop. Later projects
-- replace them: Ansible Vault (08), pipeline secrets (10), and
-- HashiCorp Vault dynamic credentials (17).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS catalog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS user_db    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS order_db   CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE DATABASE IF NOT EXISTS review_db  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

CREATE USER IF NOT EXISTS 'catalog_svc'@'%' IDENTIFIED BY 'catalog_dev_pw';
CREATE USER IF NOT EXISTS 'user_svc'@'%'    IDENTIFIED BY 'user_dev_pw';
CREATE USER IF NOT EXISTS 'order_svc'@'%'   IDENTIFIED BY 'order_dev_pw';
CREATE USER IF NOT EXISTS 'review_svc'@'%'  IDENTIFIED BY 'review_dev_pw';

-- Data access only (SELECT/INSERT/UPDATE/DELETE): the services can't drop or alter tables.
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog_db.* TO 'catalog_svc'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON user_db.*    TO 'user_svc'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON order_db.*   TO 'order_svc'@'%';
GRANT SELECT, INSERT, UPDATE, DELETE ON review_db.*  TO 'review_svc'@'%';

FLUSH PRIVILEGES;
