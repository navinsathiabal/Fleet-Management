/**
 * WebSocket Service for Real-time Updates
 */

let wss = null;
const clients = new Set();

export function initializeWebSocket(websocketServer) {
  wss = websocketServer;

  wss.on('connection', (ws) => {
    console.log(' New WebSocket client connected');
    clients.add(ws);

    ws.on('close', () => {
      console.log(' WebSocket client disconnected');
      clients.delete(ws);
    });

    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });

    // Send initial connection confirmation
    ws.send(JSON.stringify({
      type: 'CONNECTED',
      message: 'Connected to Fleet Management System',
      timestamp: new Date().toISOString()
    }));
  });

  console.log(' WebSocket service initialized');
}

/**
 * Broadcast a message to all connected clients
 */
function broadcast(message) {
  if (!wss) return;

  const data = JSON.stringify(message);
  
  clients.forEach((client) => {
    if (client.readyState === 1) { // OPEN state
      client.send(data);
    }
  });
}

/**
 * Broadcast order status update
 */
export function broadcastOrderUpdate(orderId, newState) {
  broadcast({
    type: 'ORDER_UPDATE',
    orderId,
    newState,
    timestamp: new Date().toISOString()
  });
}

/**
 * Broadcast fleet status update
 */
export function broadcastFleetUpdate() {
  broadcast({
    type: 'FLEET_UPDATE',
    timestamp: new Date().toISOString()
  });
}

/**
 * Broadcast new assignment to specific agent
 */
export function broadcastNewAssignment(agentId, assignmentData) {
  broadcast({
    type: 'NEW_ASSIGNMENT',
    agentId,
    assignment: assignmentData,
    timestamp: new Date().toISOString()
  });
}

/**
 * Broadcast agent status change
 */
export function broadcastAgentStatus(agentId, status) {
  broadcast({
    type: 'AGENT_STATUS',
    agentId,
    status,
    timestamp: new Date().toISOString()
  });
}
