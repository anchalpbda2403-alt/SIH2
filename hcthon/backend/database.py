"""SQLite database setup and helper functions for AgroAssist."""

import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "agroassist.db"


def get_db():
    """Get a database connection with row_factory set."""
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def _add_column_if_missing(cursor, table, column, col_type):
    """Add a column to a table if it doesn't already exist."""
    cursor.execute(f"PRAGMA table_info({table})")
    columns = [row[1] for row in cursor.fetchall()]
    if column not in columns:
        cursor.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_type}")


def init_db():
    """Create all tables if they don't exist and migrate schema if needed."""
    conn = get_db()
    cursor = conn.cursor()

    # Users table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            mobile TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Farmer profiles
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            crop_name TEXT,
            farm_size TEXT,
            farm_location TEXT,
            email TEXT,
            state TEXT,
            district TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    # Migrate: add new columns to profiles if they don't exist
    _add_column_if_missing(cursor, "profiles", "email", "TEXT")
    _add_column_if_missing(cursor, "profiles", "state", "TEXT")
    _add_column_if_missing(cursor, "profiles", "district", "TEXT")

    # Market prices
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS market_prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            crop_name TEXT NOT NULL,
            price_per_kg REAL NOT NULL,
            change_percent REAL DEFAULT 0,
            market_name TEXT DEFAULT 'Local Mandi',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)

    # Buyers
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS buyers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            looking_for TEXT NOT NULL,
            location TEXT NOT NULL,
            phone TEXT,
            icon TEXT DEFAULT '🏪'
        )
    """)

    # Transport/logistics
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transport (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            vehicle_name TEXT NOT NULL,
            capacity TEXT NOT NULL,
            price_estimate INTEGER NOT NULL,
            icon TEXT DEFAULT '🚚'
        )
    """)

    # Bookings
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            transport_id INTEGER NOT NULL,
            pickup_location TEXT,
            delivery_location TEXT,
            status TEXT DEFAULT 'pending',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (transport_id) REFERENCES transport(id)
        )
    """)

    # Soil data
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS soil_data (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            moisture REAL,
            temperature REAL,
            ph REAL,
            nitrogen REAL,
            phosphorus REAL,
            potassium REAL,
            recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)

    # Price forecast
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS price_forecast (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            crop_name TEXT NOT NULL,
            day_label TEXT NOT NULL,
            predicted_price REAL NOT NULL
        )
    """)

    conn.commit()

    # Seed data if tables are empty
    _seed_data(conn)
    conn.close()


def _seed_data(conn):
    """Insert sample data if tables are empty."""
    cursor = conn.cursor()

    # Seed market prices
    cursor.execute("SELECT COUNT(*) FROM market_prices")
    if cursor.fetchone()[0] == 0:
        prices = [
            ("Tomato", 40, 8.0, "Local Mandi"),
            ("Potato", 32, 5.0, "Local Mandi"),
            ("Onion", 35, -3.0, "Local Mandi"),
            ("Wheat", 28, 2.0, "Local Mandi"),
            ("Rice", 45, 4.0, "Local Mandi"),
            ("Soybean", 55, 6.0, "Local Mandi"),
        ]
        cursor.executemany(
            "INSERT INTO market_prices (crop_name, price_per_kg, change_percent, market_name) VALUES (?, ?, ?, ?)",
            prices
        )

    # Seed buyers
    cursor.execute("SELECT COUNT(*) FROM buyers")
    if cursor.fetchone()[0] == 0:
        buyers = [
            ("Fresh Mart", "Tomato", "Indore", "9876543210", "🏪"),
            ("Green Basket", "Potato", "Bhopal", "9876543211", "🛒"),
            ("Agro Traders", "Wheat", "Ujjain", "9876543212", "🏬"),
            ("Farm Fresh", "Onion", "Dewas", "9876543213", "🌾"),
            ("Crop Connect", "Rice", "Jabalpur", "9876543214", "🏪"),
            ("Kisan Bazaar", "Soybean", "Gwalior", "9876543215", "🛒"),
        ]
        cursor.executemany(
            "INSERT INTO buyers (name, looking_for, location, phone, icon) VALUES (?, ?, ?, ?, ?)",
            buyers
        )

    # Seed transport
    cursor.execute("SELECT COUNT(*) FROM transport")
    if cursor.fetchone()[0] == 0:
        transport = [
            ("Mini Truck", "1 Ton", 800, "🚚"),
            ("Tractor", "2 Tons", 1200, "🚜"),
            ("Large Truck", "5 Tons", 2500, "🚛"),
            ("Pickup Van", "500 kg", 500, "🚐"),
        ]
        cursor.executemany(
            "INSERT INTO transport (vehicle_name, capacity, price_estimate, icon) VALUES (?, ?, ?, ?)",
            transport
        )

    # Seed price forecast
    cursor.execute("SELECT COUNT(*) FROM price_forecast")
    if cursor.fetchone()[0] == 0:
        forecasts = [
            ("Tomato", "Today", 40), ("Tomato", "Day 2", 42), ("Tomato", "Day 3", 43),
            ("Tomato", "Day 4", 45), ("Tomato", "Day 5", 46), ("Tomato", "Day 6", 44),
            ("Tomato", "Day 7", 47),
            ("Potato", "Today", 32), ("Potato", "Day 2", 33), ("Potato", "Day 3", 34),
            ("Potato", "Day 4", 35), ("Potato", "Day 5", 34), ("Potato", "Day 6", 36),
            ("Potato", "Day 7", 37),
            ("Onion", "Today", 35), ("Onion", "Day 2", 34), ("Onion", "Day 3", 33),
            ("Onion", "Day 4", 32), ("Onion", "Day 5", 33), ("Onion", "Day 6", 34),
            ("Onion", "Day 7", 35),
            ("Wheat", "Today", 28), ("Wheat", "Day 2", 29), ("Wheat", "Day 3", 29),
            ("Wheat", "Day 4", 30), ("Wheat", "Day 5", 30), ("Wheat", "Day 6", 31),
            ("Wheat", "Day 7", 31),
        ]
        cursor.executemany(
            "INSERT INTO price_forecast (crop_name, day_label, predicted_price) VALUES (?, ?, ?)",
            forecasts
        )

    conn.commit()
