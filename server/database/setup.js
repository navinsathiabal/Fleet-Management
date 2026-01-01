import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new sqlite3.Database(join(__dirname, 'fleet.db'));

db.serialize(() => {
  // Customer Table
  db.run(`
    CREATE TABLE IF NOT EXISTS Customer (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      phone VARCHAR(20),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Restaurant Table
  db.run(`
    CREATE TABLE IF NOT EXISTS Restaurant (
      restaurant_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(255) NOT NULL,
      prep_capacity INTEGER DEFAULT 5,
      address TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // MenuItem Table
  db.run(`
    CREATE TABLE IF NOT EXISTS MenuItem (
      item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL,
      name VARCHAR(255) NOT NULL,
      price DECIMAL(10, 2) NOT NULL,
      is_available BOOLEAN DEFAULT 1,
      FOREIGN KEY (restaurant_id) REFERENCES Restaurant(restaurant_id)
    )
  `);

  // DeliveryAgent Table
  db.run(`
    CREATE TABLE IF NOT EXISTS DeliveryAgent (
      agent_id INTEGER PRIMARY KEY AUTOINCREMENT,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      phone VARCHAR(20),
      max_capacity INTEGER DEFAULT 1,
      status VARCHAR(20) DEFAULT 'AVAILABLE',
      current_load INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CHECK (status IN ('AVAILABLE', 'BUSY', 'OFFLINE'))
    )
  `);

  // Order Table
  db.run(`
    CREATE TABLE IF NOT EXISTS "Order" (
      order_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      restaurant_id INTEGER NOT NULL,
      order_state VARCHAR(20) DEFAULT 'CREATED',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES Customer(customer_id),
      FOREIGN KEY (restaurant_id) REFERENCES Restaurant(restaurant_id),
      CHECK (order_state IN ('CREATED', 'ACCEPTED', 'READY', 'ASSIGNED', 'DELIVERED', 'CANCELLED'))
    )
  `);

  // OrderItem Table
  db.run(`
    CREATE TABLE IF NOT EXISTS OrderItem (
      order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES "Order"(order_id),
      FOREIGN KEY (item_id) REFERENCES MenuItem(item_id)
    )
  `);

  // DeliveryAssignment Table
  db.run(`
    CREATE TABLE IF NOT EXISTS DeliveryAssignment (
      assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      agent_id INTEGER NOT NULL,
      assignment_status VARCHAR(20) DEFAULT 'ASSIGNED',
      assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      completed_at TIMESTAMP,
      rejected_at TIMESTAMP,
      rejection_reason TEXT,
      FOREIGN KEY (order_id) REFERENCES "Order"(order_id),
      FOREIGN KEY (agent_id) REFERENCES DeliveryAgent(agent_id),
      CHECK (assignment_status IN ('ASSIGNED', 'ACCEPTED', 'REJECTED', 'COMPLETED'))
    )
  `);

  // OrderStateHistory Table
  db.run(`
    CREATE TABLE IF NOT EXISTS OrderStateHistory (
      history_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      state VARCHAR(20) NOT NULL,
      acknowledged_by VARCHAR(20) NOT NULL,
      acknowledged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      FOREIGN KEY (order_id) REFERENCES "Order"(order_id),
      CHECK (acknowledged_by IN ('CUSTOMER', 'RESTAURANT', 'AGENT', 'SYSTEM'))
    )
  `);

  // Rating Table
  db.run(`
    CREATE TABLE IF NOT EXISTS Rating (
      rating_id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      stars INTEGER NOT NULL,
      comment TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES "Order"(order_id),
      FOREIGN KEY (customer_id) REFERENCES Customer(customer_id),
      CHECK (stars >= 1 AND stars <= 5)
    )
  `);

  console.log('✅ Database tables created successfully!');
});

db.close();
