import DeliveryAgent from '../models/DeliveryAgent.js';
import Order from '../models/Order.js';
import DeliveryAssignment from '../models/DeliveryAssignment.js';
import OrderStateHistory from '../models/OrderStateHistory.js';
import { broadcastFleetUpdate, broadcastOrderUpdate } from './websocketService.js';

export async function getAvailableAgents() {
  const agents = await DeliveryAgent.find({
    status: 'AVAILABLE',
    $expr: { $lt: ['$currentLoad', '$maxCapacity'] }
  }).sort({ currentLoad: 1, _id: 1 });
  
  return agents;
}

export async function autoAssignAgent(orderId) {
  try {
    console.log(`Auto-assigning agent for order ${orderId}...`);

    const order = await Order.findOne({ _id: orderId, orderState: 'READY' });

    if (!order) {
      throw new Error('Order not found or not in READY state');
    }

    const existingAssignment = await DeliveryAssignment.findOne({
      orderId,
      assignmentStatus: { $in: ['ASSIGNED', 'ACCEPTED'] }
    });

    if (existingAssignment) {
      console.log(` Order ${orderId} already has an active assignment`);
      return existingAssignment;
    }

    const availableAgents = await getAvailableAgents();

    if (availableAgents.length === 0) {
      console.log(` No available agents for order ${orderId}`);
      return null;
    }

    const selectedAgent = availableAgents[0];

    const assignment = await DeliveryAssignment.create({
      orderId,
      agentId: selectedAgent._id,
      assignmentStatus: 'ASSIGNED'
    });

    order.orderState = 'ASSIGNED';
    await order.save();

    await OrderStateHistory.create({
      orderId,
      state: 'ASSIGNED',
      acknowledgedBy: 'SYSTEM',
      notes: `Assigned to agent ${selectedAgent.name}`
    });

    selectedAgent.currentLoad += 1;
    if (selectedAgent.currentLoad >= selectedAgent.maxCapacity) {
      selectedAgent.status = 'BUSY';
    }
    await selectedAgent.save();

    console.log(` Order ${orderId} assigned to agent ${selectedAgent.name}`);

    broadcastOrderUpdate(orderId, 'ASSIGNED');
    broadcastFleetUpdate();

    return assignment;
  } catch (error) {
    console.error(' Error in autoAssignAgent:', error);
    throw error;
  }
}

export async function acceptOrder(assignmentId, agentId) {
  try {
    const assignment = await DeliveryAssignment.findOne({
      _id: assignmentId,
      agentId
    });

    if (!assignment) {
      throw new Error('Assignment not found');
    }

    if (assignment.assignmentStatus !== 'ASSIGNED') {
      throw new Error('Assignment already processed');
    }

    assignment.assignmentStatus = 'ACCEPTED';
    await assignment.save();

    await OrderStateHistory.create({
      orderId: assignment.orderId,
      state: 'ASSIGNED',
      acknowledgedBy: 'AGENT',
      notes: 'Agent accepted delivery'
    });

    console.log(` Agent ${agentId} accepted assignment ${assignmentId}`);

    broadcastOrderUpdate(assignment.orderId, 'ASSIGNED');
    broadcastFleetUpdate();

    return { success: true, message: 'Order accepted' };
  } catch (error) {
    console.error(' Error in acceptOrder:', error);
    throw error;
  }
}

export async function rejectOrder(assignmentId, agentId, reason = '') {
  try {
    const assignment = await DeliveryAssignment.findOne({
      _id: assignmentId,
      agentId
    });

    if (!assignment) {
      throw new Error('Assignment not found');
    }

    if (assignment.assignmentStatus !== 'ASSIGNED') {
      throw new Error('Assignment already processed');
    }

    assignment.assignmentStatus = 'REJECTED';
    assignment.rejectedAt = new Date();
    assignment.rejectionReason = reason;
    await assignment.save();

    const agent = await DeliveryAgent.findById(agentId);
    agent.currentLoad = Math.max(0, agent.currentLoad - 1);
    agent.status = agent.currentLoad < agent.maxCapacity ? 'AVAILABLE' : 'BUSY';
    await agent.save();

    const order = await Order.findById(assignment.orderId);
    order.orderState = 'READY';
    await order.save();

    await OrderStateHistory.create({
      orderId: assignment.orderId,
      state: 'READY',
      acknowledgedBy: 'AGENT',
      notes: `Agent rejected: ${reason}`
    });

    console.log(` Agent ${agentId} rejected assignment ${assignmentId}. Reassigning...`);

    const newAssignment = await autoAssignAgent(assignment.orderId);

    if (!newAssignment) {
      console.log(` No available agents to reassign order ${assignment.orderId}`);
    }

    broadcastFleetUpdate();

    return { 
      success: true, 
      message: 'Order rejected and reassigned',
      reassigned: !!newAssignment
    };
  } catch (error) {
    console.error(' Error in rejectOrder:', error);
    throw error;
  }
}

export async function markOrderDelivered(assignmentId, agentId) {
  try {
    const assignment = await DeliveryAssignment.findOne({
      _id: assignmentId,
      agentId
    });

    if (!assignment) {
      throw new Error('Assignment not found');
    }

    if (assignment.assignmentStatus === 'COMPLETED') {
      throw new Error('Order already marked as delivered');
    }

    assignment.assignmentStatus = 'COMPLETED';
    assignment.completedAt = new Date();
    await assignment.save();

    const order = await Order.findById(assignment.orderId);
    order.orderState = 'DELIVERED';
    order.completedAt = new Date();
    await order.save();

    await OrderStateHistory.create({
      orderId: assignment.orderId,
      state: 'DELIVERED',
      acknowledgedBy: 'AGENT',
      notes: 'Order delivered successfully'
    });

    const agent = await DeliveryAgent.findById(agentId);
    agent.currentLoad = Math.max(0, agent.currentLoad - 1);
    agent.status = agent.currentLoad < agent.maxCapacity ? 'AVAILABLE' : 'BUSY';
    await agent.save();

    console.log(`Order ${assignment.orderId} marked as delivered by agent ${agentId}`);

    broadcastOrderUpdate(assignment.orderId, 'DELIVERED');
    broadcastFleetUpdate();

    await assignPendingOrders();

    return { success: true, message: 'Order marked as delivered' };
  } catch (error) {
    console.error(' Error in markOrderDelivered:', error);
    throw error;
  }
}

export async function getFleetStats() {
  const totalAgents = await DeliveryAgent.countDocuments();
  const availableAgents = await DeliveryAgent.countDocuments({ status: 'AVAILABLE' });
  const busyAgents = await DeliveryAgent.countDocuments({ status: 'BUSY' });
  const offlineAgents = await DeliveryAgent.countDocuments({ status: 'OFFLINE' });
  
  const agents = await DeliveryAgent.find();
  const totalActiveDeliveries = agents.reduce((sum, agent) => sum + agent.currentLoad, 0);

  return {
    total_agents: totalAgents,
    available_agents: availableAgents,
    busy_agents: busyAgents,
    offline_agents: offlineAgents,
    total_active_deliveries: totalActiveDeliveries
  };
}

export async function getActiveAssignments() {
  const assignments = await DeliveryAssignment.find({
    assignmentStatus: { $in: ['ASSIGNED', 'ACCEPTED'] }
  })
    .populate('orderId')
    .populate('agentId')
    .sort({ assignedAt: -1 });

  const enrichedAssignments = await Promise.all(
    assignments.map(async (assignment) => {
      const order = await Order.findById(assignment.orderId)
        .populate('customerId');
      
      if (!order || !assignment.agentId || !order.customerId) {
        console.warn(` Skipping assignment ${assignment._id} - missing order or agent data`);
        return null;
      }
      
      return {
        assignment_id: assignment._id,
        order_id: order._id,
        order_state: order.orderState,
        order_created_at: order.createdAt,
        assignment_status: assignment.assignmentStatus,
        assigned_at: assignment.assignedAt,
        agent_name: assignment.agentId.name,
        agent_phone: assignment.agentId.phone,
        customer_name: order.customerId.name
      };
    })
  );

  return enrichedAssignments.filter(a => a !== null);
}

export async function assignPendingOrders() {
  try {
    const readyOrders = await Order.find({ orderState: 'READY' });
    
    if (readyOrders.length === 0) {
      return;
    }

    console.log(` Attempting to assign ${readyOrders.length} pending READY orders...`);

    let assignedCount = 0;
    for (const order of readyOrders) {
      const existingAssignment = await DeliveryAssignment.findOne({
        orderId: order._id,
        assignmentStatus: { $in: ['ASSIGNED', 'ACCEPTED'] }
      });

      if (!existingAssignment) {
        const assignment = await autoAssignAgent(order._id);
        if (assignment) {
          assignedCount++;
        }
      }
    }

    if (assignedCount > 0) {
      console.log(` Assigned ${assignedCount} pending orders to available agents`);
    }
  } catch (error) {
    console.error(' Error in assignPendingOrders:', error);
  }
}
