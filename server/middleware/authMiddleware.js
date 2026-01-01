import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your_super_secret_jwt_key';

/**
 * Middleware to verify JWT token for protected routes
 */
export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }

    req.user = user;
    next();
  });
}

/**
 * Generate JWT token for agent
 */
export function generateToken(agent) {
  return jwt.sign(
    { 
      agentId: agent._id || agent.agent_id, 
      email: agent.email,
      name: agent.name 
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}
