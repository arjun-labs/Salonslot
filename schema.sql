CREATE TABLE IF NOT EXISTS hotels(
  id SERIAL PRIMARY KEY, name TEXT NOT NULL, tagline TEXT NOT NULL DEFAULT '',
  chef_wa TEXT NOT NULL DEFAULT '', active_until TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS users(
  id SERIAL PRIMARY KEY, hotel_id INT REFERENCES hotels(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK(role IN('admin','owner','chef')), name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, pass TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(
  hash TEXT PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires TIMESTAMPTZ NOT NULL);
CREATE TABLE IF NOT EXISTS dining_tables(
  id SERIAL PRIMARY KEY, hotel_id INT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  no INT NOT NULL, token TEXT NOT NULL UNIQUE, UNIQUE(hotel_id,no));
CREATE TABLE IF NOT EXISTS items(
  id SERIAL PRIMARY KEY, hotel_id INT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  category TEXT NOT NULL, name TEXT NOT NULL, price INT NOT NULL CHECK(price>0), veg BOOLEAN NOT NULL DEFAULT true,
  available BOOLEAN NOT NULL DEFAULT true, photo BYTEA, photo_v INT NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS orders(
  id SERIAL PRIMARY KEY, hotel_id INT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  no INT NOT NULL, table_no INT NOT NULL, client_key TEXT NOT NULL, lines JSONB NOT NULL, total INT NOT NULL,
  note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new' CHECK(status IN('new','cooking','ready','served','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), UNIQUE(hotel_id,client_key));
CREATE INDEX IF NOT EXISTS orders_hotel_time ON orders(hotel_id,created_at DESC);
CREATE TABLE IF NOT EXISTS payments(
  id SERIAL PRIMARY KEY, hotel_id INT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  method TEXT NOT NULL, ref TEXT NOT NULL UNIQUE, amount INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN('created','pending','paid','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), paid_at TIMESTAMPTZ);
