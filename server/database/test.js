import mongoose from 'mongoose';
import { connectDB } from './db.js';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';

async function testOrders() {
  try {
    await connectDB();
    
    console.log('Testing orders...');
    
    // Get all orders
    const orders = await Order.find();
    console.log(`Found ${orders.length} orders`);
    
    // Get all customers
    const customers = await Customer.find();
    console.log(`Found ${customers.length} customers`);
    
    // Try to populate
    const populatedOrders = await Order.find().populate('customerId');
    console.log('\\nPopulated orders:');
    populatedOrders.forEach(o => {
      console.log(`Order ${o._id}: Customer = ${o.customerId ? o.customerId.name : 'NULL'}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

testOrders();
