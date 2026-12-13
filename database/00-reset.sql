-- =====================================================================
-- ShelfWise: DELETE EVERYTHING and start over (local development only)
-- Drops all four databases (every book, user, order and review) and the
-- four service accounts. Afterwards run 01, 02 and 03 again.
-- =====================================================================

DROP DATABASE IF EXISTS catalog_db;
DROP DATABASE IF EXISTS user_db;
DROP DATABASE IF EXISTS order_db;
DROP DATABASE IF EXISTS review_db;

DROP USER IF EXISTS 'catalog_svc'@'%';
DROP USER IF EXISTS 'user_svc'@'%';
DROP USER IF EXISTS 'order_svc'@'%';
DROP USER IF EXISTS 'review_svc'@'%';
