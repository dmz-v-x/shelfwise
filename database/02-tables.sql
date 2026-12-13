-- =====================================================================
-- ShelfWise: tables for all four services
--
-- Notice what's missing: there are no foreign keys BETWEEN databases.
-- order_db.orders.user_id points at a user in user_db, but MySQL can't
-- enforce that because the services must stay independent (later, each
-- could live on a different server). Instead:
--   * user ids come from the signed login token (JWT) the user-service issues
--   * book ids, prices and stock are confirmed by calling catalog-service
-- Foreign keys INSIDE one database are still used.
-- =====================================================================

-- ---------- catalog-service (Node.js) ----------
USE catalog_db;

CREATE TABLE IF NOT EXISTS authors (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(150) NOT NULL,
  bio        TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS books (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(255) NOT NULL,
  author_id      INT UNSIGNED NOT NULL,
  genre          VARCHAR(50)  NOT NULL,
  description    TEXT,
  price          DECIMAL(10,2) NOT NULL CHECK (price >= 0),
  stock          INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  published_year SMALLINT,
  cover_image    VARCHAR(255),           -- file name, e.g. 'dracula.svg' (frontend/images/covers/)
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_books_author FOREIGN KEY (author_id) REFERENCES authors(id),
  INDEX idx_books_genre (genre),
  FULLTEXT INDEX ft_books_title_desc (title, description)
);

-- ---------- user-service (.NET) ----------
USE user_db;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,   -- never store plain passwords
  full_name     VARCHAR(150) NOT NULL,
  role          ENUM('customer','admin') NOT NULL DEFAULT 'customer',
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- order-service (Java) ----------
USE order_db;

CREATE TABLE IF NOT EXISTS orders (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,      -- lives in user_db (taken from the JWT)
  status     ENUM('PENDING','PAID','SHIPPED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  total      DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_orders_user (user_id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id   INT UNSIGNED NOT NULL,
  book_id    INT UNSIGNED NOT NULL,      -- lives in catalog_db
  title      VARCHAR(255) NOT NULL,      -- snapshot: keeps the receipt correct if the book is renamed
  unit_price DECIMAL(10,2) NOT NULL,     -- snapshot: keeps the receipt correct if the price changes
  quantity   INT NOT NULL CHECK (quantity > 0),
  CONSTRAINT fk_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- ---------- review-service (Python) ----------
USE review_db;

CREATE TABLE IF NOT EXISTS reviews (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  book_id    INT UNSIGNED NOT NULL,      -- lives in catalog_db
  user_id    INT UNSIGNED NOT NULL,      -- lives in user_db
  user_name  VARCHAR(150) NOT NULL,      -- snapshot of the reviewer's name, so we don't call user-service per review
  rating     TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_one_review_per_user (book_id, user_id),
  INDEX idx_reviews_book (book_id)
);
