import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from './db.js';

// Import models
import Customer from '../models/Customer.js';
import MenuItem from '../models/MenuItem.js';
import DeliveryAgent from '../models/DeliveryAgent.js';
import Order from '../models/Order.js';
import OrderItem from '../models/OrderItem.js';
import OrderStateHistory from '../models/OrderStateHistory.js';
import DeliveryAssignment from '../models/DeliveryAssignment.js';

async function seedDatabase() {
  try {
    console.log('🌱 Starting MongoDB database seeding...');

    // Connect to database
    await connectDB();

    // Clear existing data
    await Customer.deleteMany({});
    await MenuItem.deleteMany({});
    await DeliveryAgent.deleteMany({});
    await Order.deleteMany({});
    await OrderItem.deleteMany({});
    await OrderStateHistory.deleteMany({});
    await DeliveryAssignment.deleteMany({});
    console.log('✅ Cleared existing data');

    // Seed Customers
    const customers = await Customer.create([
      { name: 'Customer1', email: 'cust1@example.com', phone: '1234567890' },
      { name: 'Customer2', email: 'cust2@example.com', phone: '0987654321' },
      { name: 'Customer3', email: 'cust3@example.com', phone: '5555555555' }
    ]);
    console.log('✅ Customers seeded');

    // Seed Menu Items (Single Restaurant - no restaurant reference)
    const menuItems = await MenuItem.create([
      { name: 'Shawarma', price: 129.99, isAvailable: true },
      { name: 'Pizza', price: 219.99, isAvailable: true },
      { name: 'Naan', price: 59.99, isAvailable: true },
      { name: 'Butter Chicken', price: 159.99, isAvailable: true },
      { name: 'Rose Milk', price: 49.99, isAvailable: true },
      { name: 'Black Forest', price: 59.99, isAvailable: true }
    ]);
    console.log(' Menu items seeded (single restaurant)');

    // Seed Delivery Agents with hashed passwords
    const password = await bcrypt.hash('password123', 10);

    const agents = await DeliveryAgent.create([
      { name: 'Agent 1', email: 'agent1@delivery.com', passwordHash: password, phone: '1111111111', maxCapacity: 1, status: 'OFFLINE' },
      { name: 'Agent 2', email: 'agent2@delivery.com', passwordHash: password, phone: '2222222222', maxCapacity: 1, status: 'OFFLINE' },
      { name: 'Agent 3', email: 'agent3@delivery.com', passwordHash: password, phone: '3333333333', maxCapacity: 1, status: 'OFFLINE' },
      { name: 'Agent 4', email: 'agent4@delivery.com', passwordHash: password, phone: '4444444444', maxCapacity: 1, status: 'OFFLINE' }
    ]);
    console.log(' Delivery agents seeded (password: password123)');

    // Seed Sample Orders (no restaurant reference)
    const now = new Date();
    const orders = await Order.create([
      {
        customerId: customers[0]._id,
        orderState: 'CREATED',
        createdAt: new Date(now.getTime() - 10 * 60000) // 10 minutes ago
      },
      {
        customerId: customers[1]._id,
        orderState: 'ACCEPTED',
        createdAt: new Date(now.getTime() - 5 * 60000) // 5 minutes ago
      },
      {
        customerId: customers[2]._id,
        orderState: 'ACCEPTED', // Changed from READY to ACCEPTED
        createdAt: new Date(now.getTime() - 2 * 60000) // 2 minutes ago
      }
    ]);
    console.log(' Sample orders seeded');

    // Seed Order Items
    await OrderItem.create([
      { orderId: orders[0]._id, itemId: menuItems[0]._id, quantity: 2 },
      { orderId: orders[0]._id, itemId: menuItems[1]._id, quantity: 1 },
      { orderId: orders[1]._id, itemId: menuItems[2]._id, quantity: 1 },
      { orderId: orders[2]._id, itemId: menuItems[4]._id, quantity: 3 }
    ]);
    console.log(' Order items seeded');

    // Seed Order State History
    await OrderStateHistory.create([
      {
        orderId: orders[0]._id,
        state: 'CREATED',
        acknowledgedBy: 'CUSTOMER',
        acknowledgedAt: new Date(now.getTime() - 10 * 60000)
      },
      {
        orderId: orders[1]._id,
        state: 'CREATED',
        acknowledgedBy: 'CUSTOMER',
        acknowledgedAt: new Date(now.getTime() - 5 * 60000)
      },
      {
        orderId: orders[1]._id,
        state: 'ACCEPTED',
        acknowledgedBy: 'RESTAURANT',
        acknowledgedAt: new Date(now.getTime() - 4 * 60000)
      },
      {
        orderId: orders[2]._id,
        state: 'CREATED',
        acknowledgedBy: 'CUSTOMER',
        acknowledgedAt: new Date(now.getTime() - 3 * 60000)
      },
      {
        orderId: orders[2]._id,
        state: 'ACCEPTED',
        acknowledgedBy: 'RESTAURANT',
        acknowledgedAt: new Date(now.getTime() - 2 * 60000)
      }
    ]);
    console.log(' Order state history seeded');

    console.log(' MongoDB database seeding completed successfully!');
    console.log('\n Summary (Single Restaurant System):');
    console.log(`   - ${customers.length} customers`);
    console.log(`   - ${menuItems.length} menu items (single restaurant)`);
    console.log(`   - ${agents.length} delivery agents`);
    console.log(`   - ${orders.length} sample orders`);

    process.exit(0);
  } catch (error) {
    console.error(' Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
