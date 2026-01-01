import express from 'express';
import Order from '../models/Order.js';
import Customer from '../models/Customer.js';
import OrderItem from '../models/OrderItem.js';
import DeliveryAssignment from '../models/DeliveryAssignment.js';
import OrderStateHistory from '../models/OrderStateHistory.js';
import { autoAssignAgent } from '../services/fleetService.js';
import { broadcastOrderUpdate } from '../services/websocketService.js';

const router = express.Router();

/**
 * GET /api/orders/test
 * Simple test endpoint
 */
router.get('/test', async (req, res) => {
  try {
    const orders = await Order.find().limit(3);
    const customers = await Customer.find();
    
    const result = [];
    for (const order of orders) {
      const customer = customers.find(c => c._id.toString() === order.customerId.toString());
      result.push({
        order_id: order._id.toString(),
        order_state: order.orderState,
        customer_name: customer ? customer.name : 'Unknown',
        created_at: order.createdAt
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

/**
 * GET /api/orders/debug
 * Debug endpoint to test Order model
 */
router.get('/debug', async (req, res) => {
  try {
    const count = await Order.countDocuments();
    const orders = await Order.find().limit(1);
    res.json({ 
      success: true, 
      count, 
      sample: orders[0],
      modelName: Order.modelName 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message,
      stack: error.stack 
    });
  }
});

/**
 * GET /api/orders
 * Get all orders
 */
router.get('/', async (req, res) => {
  try {
    const { state } = req.query;
    
    const query = state ? { orderState: state } : {};
    
    console.log('Fetching orders with query:', query);
    
    const orders = await Order.find(query).sort({ createdAt: -1 });
    const customers = await Customer.find();

    console.log(`Found ${orders.length} orders and ${customers.length} customers`);

    const formattedOrders = [];
    for (const order of orders) {
      const customer = customers.find(c => c._id.toString() === order.customerId.toString());
      if (customer) {
        formattedOrders.push({
          order_id: order._id.toString(),
          customer_id: customer._id.toString(),
          order_state: order.orderState,
          created_at: order.createdAt,
          completed_at: order.completedAt,
          customer_name: customer.name
        });
      } else {
        console.warn(`Order ${order._id} has no matching customer`);
      }
    }

    console.log(`Returning ${formattedOrders.length} formatted orders`);
    res.json(formattedOrders);
  } catch (error) {
    console.error('Get orders error:', error.message);
    console.error('Stack:', error.stack);
    res.status(500).json({ error: 'Failed to get orders', details: error.message });
  }
});

// ... rest of the routes remain the same
export default router;
