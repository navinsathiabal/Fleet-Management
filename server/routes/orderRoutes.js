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

    console.log(`Found ${orders.length} orders and ${customers.length} drivers`);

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

/**
 * GET /api/orders/:orderId
 * Get order details
 */
router.get('/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findById(orderId)
      .populate('customerId');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Get order items
    const items = await OrderItem.find({ orderId })
      .populate('itemId');

    // Get assignment if exists
    const assignment = await DeliveryAssignment.findOne({ orderId })
      .populate('agentId')
      .sort({ assignedAt: -1 });

    // Get state history
    const history = await OrderStateHistory.find({ orderId })
      .sort({ acknowledgedAt: 1 });

    res.json({
      order_id: order._id,
      customer_id: order.customerId._id,
      order_state: order.orderState,
      created_at: order.createdAt,
      completed_at: order.completedAt,
      customer_name: order.customerId.name,
      customer_phone: order.customerId.phone,
      items: items.map(i => ({
        order_item_id: i._id,
        item_id: i.itemId._id,
        item_name: i.itemId.name,
        price: i.itemId.price,
        quantity: i.quantity
      })),
      assignment: assignment ? {
        assignment_id: assignment._id,
        agent_id: assignment.agentId._id,
        agent_name: assignment.agentId.name,
        agent_phone: assignment.agentId.phone,
        assignment_status: assignment.assignmentStatus,
        assigned_at: assignment.assignedAt
      } : null,
      history: history.map(h => ({
        history_id: h._id,
        state: h.state,
        acknowledged_by: h.acknowledgedBy,
        acknowledged_at: h.acknowledgedAt,
        notes: h.notes
      }))
    });
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Failed to get order' });
  }
});

/**
 * POST /api/orders/:orderId/mark-ready
 * Restaurant marks order as ready (triggers auto-assignment)
 */
router.post('/:orderId/mark-ready', async (req, res) => {
  try {
    const { orderId } = req.params;

    // Verify order exists and is in ACCEPTED state
    const order = await Order.findOne({ _id: orderId, orderState: 'ACCEPTED' });

    if (!order) {
      return res.status(400).json({
        error: 'Order not found or not in ACCEPTED state'
      });
    }

    // Update order state to READY
    order.orderState = 'READY';
    await order.save();

    // Add to history
    await OrderStateHistory.create({
      orderId,
      state: 'READY',
      acknowledgedBy: 'RESTAURANT',
      notes: 'Food prepared and ready for pickup'
    });

    broadcastOrderUpdate(orderId, 'READY');

    // Auto-assign agent
    const assignment = await autoAssignAgent(orderId);

    res.json({
      message: 'Order marked as ready',
      assigned: !!assignment,
      assignment
    });
  } catch (error) {
    console.error('Mark ready error:', error);
    res.status(500).json({ error: 'Failed to mark order as ready' });
  }
});

/**
 * POST /api/orders/:orderId/accept
 * Restaurant accepts order
 */
router.post('/:orderId/accept', async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({ _id: orderId, orderState: 'CREATED' });

    if (!order) {
      return res.status(400).json({
        error: 'Order not found or not in CREATED state'
      });
    }

    order.orderState = 'ACCEPTED';
    await order.save();

    await OrderStateHistory.create({
      orderId,
      state: 'ACCEPTED',
      acknowledgedBy: 'RESTAURANT'
    });

    broadcastOrderUpdate(orderId, 'ACCEPTED');

    res.json({ message: 'Order accepted' });
  } catch (error) {
    console.error('Accept order error:', error);
    res.status(500).json({ error: 'Failed to accept order' });
  }
});

/**
 * POST /api/orders/:orderId/cancel
 * Cancel order (only if CREATED or ACCEPTED)
 */
router.post('/:orderId/cancel', async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({
      _id: orderId,
      orderState: { $in: ['CREATED', 'ACCEPTED'] }
    });

    if (!order) {
      return res.status(400).json({
        error: 'Order cannot be cancelled at this stage'
      });
    }

    order.orderState = 'CANCELLED';
    await order.save();

    await OrderStateHistory.create({
      orderId,
      state: 'CANCELLED',
      acknowledgedBy: 'CUSTOMER'
    });

    broadcastOrderUpdate(orderId, 'CANCELLED');

    res.json({ message: 'Order cancelled' });
  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({ error: 'Failed to cancel order' });
  }
});

export default router;
