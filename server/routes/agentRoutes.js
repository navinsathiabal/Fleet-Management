import express from 'express';
import bcrypt from 'bcryptjs';
import DeliveryAgent from '../models/DeliveryAgent.js';
import DeliveryAssignment from '../models/DeliveryAssignment.js';
import Order from '../models/Order.js';
import { authenticateToken, generateToken } from '../middleware/authMiddleware.js';
import { 
  acceptOrder, 
  rejectOrder, 
  markOrderDelivered 
} from '../services/fleetService.js';
import { broadcastAgentStatus } from '../services/websocketService.js';

const router = express.Router();

/**
 * POST /api/agents/login
 * Agent login
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const agent = await DeliveryAgent.findOne({ email });

    if (!agent) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, agent.passwordHash);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update agent status to AVAILABLE on login
    agent.status = 'AVAILABLE';
    await agent.save();

    const token = generateToken({
      agent_id: agent._id,
      email: agent.email,
      name: agent.name
    });

    broadcastAgentStatus(agent._id, 'AVAILABLE');

    res.json({
      message: 'Login successful',
      token,
      agent: {
        agent_id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        max_capacity: agent.maxCapacity,
        status: 'AVAILABLE',
        current_load: agent.currentLoad
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * POST /api/agents/logout
 * Agent logout
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const agentId = req.user.agentId;

    const agent = await DeliveryAgent.findById(agentId);
    agent.status = 'OFFLINE';
    await agent.save();

    broadcastAgentStatus(agentId, 'OFFLINE');

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

/**
 * GET /api/agents/me
 * Get current agent profile
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const agent = await DeliveryAgent.findById(req.user.agentId).select('-passwordHash');

    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    res.json({
      agent_id: agent._id,
      name: agent.name,
      email: agent.email,
      phone: agent.phone,
      max_capacity: agent.maxCapacity,
      status: agent.status,
      current_load: agent.currentLoad
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

/**
 * GET /api/agents/assignments
 * Get agent's current assignments
 */
router.get('/assignments', authenticateToken, async (req, res) => {
  try {
    const assignments = await DeliveryAssignment.find({
      agentId: req.user.agentId,
      assignmentStatus: { $in: ['ASSIGNED', 'ACCEPTED'] }
    })
      .populate({
        path: 'orderId',
        populate: { path: 'customerId' }
      })
      .sort({ assignedAt: -1 });

    const formattedAssignments = assignments.map(a => ({
      assignment_id: a._id,
      order_id: a.orderId._id,
      order_state: a.orderId.orderState,
      order_created_at: a.orderId.createdAt,
      assignment_status: a.assignmentStatus,
      assigned_at: a.assignedAt,
      customer_name: a.orderId.customerId.name,
      customer_phone: a.orderId.customerId.phone
    }));

    res.json(formattedAssignments);
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ error: 'Failed to get assignments' });
  }
});

/**
 * GET /api/agents/assignments/history
 * Get agent's delivery history
 */
router.get('/assignments/history', authenticateToken, async (req, res) => {
  try {
    const history = await DeliveryAssignment.find({
      agentId: req.user.agentId,
      assignmentStatus: { $in: ['COMPLETED', 'REJECTED'] }
    })
      .populate({
        path: 'orderId',
        populate: { path: 'customerId' }
      })
      .sort({ assignedAt: -1 })
      .limit(50);

    const formattedHistory = history.map(h => ({
      assignment_id: h._id,
      order_id: h.orderId._id,
      order_state: h.orderId.orderState,
      order_created_at: h.orderId.createdAt,
      completed_at: h.completedAt,
      assignment_status: h.assignmentStatus,
      assigned_at: h.assignedAt,
      customer_name: h.orderId.customerId.name
    }));

    res.json(formattedHistory);
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to get history' });
  }
});

/**
 * POST /api/agents/assignments/:assignmentId/accept
 * Accept an assigned order
 */
router.post('/assignments/:assignmentId/accept', authenticateToken, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const result = await acceptOrder(assignmentId, req.user.agentId);
    res.json(result);
  } catch (error) {
    console.error('Accept order error:', error);
    res.status(500).json({ error: error.message || 'Failed to accept order' });
  }
});

/**
 * POST /api/agents/assignments/:assignmentId/reject
 * Reject an assigned order
 */
router.post('/assignments/:assignmentId/reject', authenticateToken, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const { reason } = req.body;
    
    const result = await rejectOrder(
      assignmentId, 
      req.user.agentId, 
      reason || 'No reason provided'
    );
    
    res.json(result);
  } catch (error) {
    console.error('Reject order error:', error);
    res.status(500).json({ error: error.message || 'Failed to reject order' });
  }
});

/**
 * POST /api/agents/assignments/:assignmentId/complete
 * Mark order as delivered
 */
router.post('/assignments/:assignmentId/complete', authenticateToken, async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const result = await markOrderDelivered(assignmentId, req.user.agentId);
    res.json(result);
  } catch (error) {
    console.error('Complete order error:', error);
    res.status(500).json({ error: error.message || 'Failed to complete order' });
  }
});

/**
 * GET /api/agents/stats
 * Get agent statistics
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const totalDeliveries = await DeliveryAssignment.countDocuments({
      agentId: req.user.agentId,
      assignmentStatus: 'COMPLETED'
    });

    const totalRejections = await DeliveryAssignment.countDocuments({
      agentId: req.user.agentId,
      assignmentStatus: 'REJECTED'
    });

    const activeDeliveries = await DeliveryAssignment.countDocuments({
      agentId: req.user.agentId,
      assignmentStatus: { $in: ['ASSIGNED', 'ACCEPTED'] }
    });

    res.json({
      total_deliveries: totalDeliveries,
      total_rejections: totalRejections,
      active_deliveries: activeDeliveries
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

export default router;
