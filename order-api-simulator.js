/**
 * Order API Simulator
 * Creates test orders for the Fleet Management System
 * 
 * Usage:
 *   node order-api-simulator.js [number_of_orders]
 * 
 * Example:
 *   node order-api-simulator.js 5    // Creates 5 orders
 *   node order-api-simulator.js      // Creates 1 order (default)
 */

import mongoose from 'mongoose';
import { connectDB } from './server/database/db.js';
import Customer from './server/models/Customer.js';
import MenuItem from './server/models/MenuItem.js';
import Order from './server/models/Order.js';
import OrderItem from './server/models/OrderItem.js';
import OrderStateHistory from './server/models/OrderStateHistory.js';

async function createOrder() {
    try {
        // Connect to database
        await connectDB();

        // Get random customer
        const customers = await Customer.find();
        if (customers.length === 0) {
            throw new Error('No customers found. Run seed script first.');
        }
        const customer = customers[Math.floor(Math.random() * customers.length)];

        // Get random menu items
        const menuItems = await MenuItem.find({ isAvailable: true });
        if (menuItems.length === 0) {
            throw new Error('No menu items found. Run seed script first.');
        }

        // Create order
        const order = await Order.create({
            customerId: customer._id,
            orderState: 'CREATED',
            createdAt: new Date()
        });

        // Add 1-3 random items to the order
        const numItems = Math.floor(Math.random() * 3) + 1;
        const selectedItems = [];

        for (let i = 0; i < numItems; i++) {
            const item = menuItems[Math.floor(Math.random() * menuItems.length)];
            const quantity = Math.floor(Math.random() * 3) + 1;

            await OrderItem.create({
                orderId: order._id,
                itemId: item._id,
                quantity
            });

            selectedItems.push({ name: item.name, quantity });
        }

        // Add to history
        await OrderStateHistory.create({
            orderId: order._id,
            state: 'CREATED',
            acknowledgedBy: 'CUSTOMER',
            acknowledgedAt: new Date()
        });

        console.log(`✅ Created order ${order._id}`);
        console.log(`   Customer: ${customer.name}`);
        console.log(`   Items: ${selectedItems.map(i => `${i.quantity}x ${i.name}`).join(', ')}`);

        return order._id;
    } catch (error) {
        console.error('❌ Error creating order:', error.message);
        throw error;
    }
}

async function main() {
    const numOrders = parseInt(process.argv[2]) || 1;

    console.log(`🔄 Creating ${numOrders} test order(s)...\n`);

    try {
        const orderIds = [];

        for (let i = 0; i < numOrders; i++) {
            const orderId = await createOrder();
            orderIds.push(orderId);

            if (i < numOrders - 1) {
                console.log(''); // Empty line between orders
            }
        }

        console.log(`\n🎉 Successfully created ${orderIds.length} order(s)!`);
        console.log('\n💡 Next steps:');
        console.log('   1. Open browser console on http://localhost:5173');
        console.log('   2. Run the quick-test-order.js script to process orders');
        console.log('   3. Or use the agent dashboard to view assignments');

        process.exit(0);
    } catch (error) {
        console.error('\n❌ Failed to create orders');
        process.exit(1);
    }
}

main();
