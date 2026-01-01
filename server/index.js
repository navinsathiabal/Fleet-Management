import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { WebSocketServer } from 'ws';
import http from 'http';

// Import database connection
import { connectDB } from './database/db.js';

// Import routes
import agentRoutes from './routes/agentRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import fleetRoutes from './routes/fleetRoutes.js';

// Import services
import { initializeWebSocket } from './services/websocketService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
await connectDB();

// Routes
app.use('/api/agents', agentRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/fleet', fleetRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Fleet Management System is running', database: 'MongoDB' });
});

// Create HTTP server
const server = http.createServer(app);

// Initialize WebSocket
const wss = new WebSocketServer({ server });
initializeWebSocket(wss);

server.listen(PORT, () => {
  console.log(` Fleet Management Server running on port ${PORT}`);
  console.log(` WebSocket server ready for real-time updates`);
  console.log(` Using MongoDB database`);
});

export default app;
