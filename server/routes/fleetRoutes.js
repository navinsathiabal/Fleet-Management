import express from 'express';
import DeliveryAgent from '../models/DeliveryAgent.js';
import DeliveryAssignment from '../models/DeliveryAssignment.js';
import Order from '../models/Order.js';
import { 
  getFleetStats, 
  getActiveAssignments,
  getAvailableAgents 
} from '../services/fleetService.js';

const router = express.Router();

/**
 * GET /api/fleet/stats
 * Get fleet statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await getFleetStats();
    res.json(stats);
  } catch (error) {
    console.error('Get fleet stats error:', error);
    res.status(500).json({ error: 'Failed to get fleet statistics' });
  }
});

/**
 * GET /api/fleet/agents
 * Get all agents with their status
 */
router.get('/agents', async (req, res) => {
  try {
    const agents = await DeliveryAgent.find()
      .select('-passwordHash')
      .sort({ name: 1 });

    const formattedAgents = agents.map(a => ({
      agent_id: a._id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      max_capacity: a.maxCapacity,
      status: a.status,
      current_load: a.currentLoad,
      created_at: a.createdAt
    }));

    res.json(formattedAgents);
  } catch (error) {
    console.error('Get agents error:', error);
    res.status(500).json({ error: 'Failed to get agents' });
  }
});

/**
 * GET /api/fleet/agents/available
 * Get available agents
 */
router.get('/agents/available', async (req, res) => {
  try {
    const agents = await getAvailableAgents();
    
    const formattedAgents = agents.map(a => ({
      agent_id: a._id,
      name: a.name,
      email: a.email,
      phone: a.phone,
      max_capacity: a.maxCapacity,
      status: a.status,
      current_load: a.currentLoad
    }));

    res.json(formattedAgents);
  } catch (error) {
    console.error('Get available agents error:', error);
    res.status(500).json({ error: 'Failed to get available agents' });
  }
});

/**
 * GET /api/fleet/assignments
 * Get all active assignments
 */
router.get('/assignments', async (req, res) => {
  try {
    const assignments = await getActiveAssignments();
    res.json(assignments);
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Failed to get assignments' });
  }
});

/**
 * GET /api/fleet/assignments/history
 * Get assignment history
 */
router.get('/assignments/history', async (req, res) => {
  try {
    const history = await DeliveryAssignment.find({
      assignmentStatus: { $in: ['COMPLETED', 'REJECTED'] }
    })
      .populate({
        path: 'orderId',
        populate: { path: 'customerId' }
      })
      .populate('agentId')
      .sort({ assignedAt: -1 })
      .limit(100);

    const formattedHistory = history.map(h => ({
      assignment_id: h._id,
      order_id: h.orderId._id,
      order_state: h.orderId.orderState,
      assignment_status: h.assignmentStatus,
      assigned_at: h.assignedAt,
      agent_name: h.agentId.name,
      customer_name: h.orderId.customerId.name
    }));

    res.json(formattedHistory);
  } catch (error) {
    console.error('Get assignment history error:', error);
    res.status(500).json({ error: 'Failed to get assignment history' });
  }
});

export default router;
