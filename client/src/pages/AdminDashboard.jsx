import React, { useState, useEffect } from 'react';
import axios from 'axios';

const AdminDashboard = () => {
  const [fleetStats, setFleetStats] = useState(null);
  const [agents, setAgents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    
    const ws = new WebSocket('ws://localhost:5000');
    ws.onmessage = () => fetchData();
    
    const interval = setInterval(fetchData, 5000);
    return () => {
      ws.close();
      clearInterval(interval);
    };
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, agentsRes, assignmentsRes, ordersRes] = await Promise.all([
        axios.get('http://localhost:5000/api/fleet/stats'),
        axios.get('http://localhost:5000/api/fleet/agents'),
        axios.get('http://localhost:5000/api/fleet/assignments'),
        axios.get('http://localhost:5000/api/orders?state=READY')
      ]);
      
      setFleetStats(statsRes.data);
      setAgents(agentsRes.data);
      setAssignments(assignmentsRes.data);
      setOrders(ordersRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const handleMarkReady = async (orderId) => {
    try {
      await axios.post(`http://localhost:5000/api/orders/${orderId}/mark-ready`);
      await fetchData();
    } catch (error) {
      alert('Failed to mark order as ready');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="navbar-content">
          <div className="navbar-brand">Fleet Management - Admin</div>
        </div>
      </nav>

      <div className="page-container">
        <div className="page-header">
          <h1 className="page-title">Fleet Overview</h1>
        </div>

        <div className="grid grid-4 mb-lg">
          <div className="stat-card">
            <div className="stat-label">Total Agents</div>
            <div className="stat-value">{fleetStats?.total_agents || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Available</div>
            <div className="stat-value">{fleetStats?.available_agents || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Busy</div>
            <div className="stat-value">{fleetStats?.busy_agents || 0}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Active Deliveries</div>
            <div className="stat-value">{fleetStats?.total_active_deliveries || 0}</div>
          </div>
        </div>

        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Delivery Agents</h2>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Status</th>
                    <th>Load</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent) => (
                    <tr key={agent.agent_id}>
                      <td>{agent.name}</td>
                      <td>
                        <span className={`badge ${
                          agent.status === 'AVAILABLE' ? 'badge-success' :
                          agent.status === 'BUSY' ? 'badge-warning' : 'badge-neutral'
                        }`}>
                          {agent.status}
                        </span>
                      </td>
                      <td>{agent.current_load}/{agent.max_capacity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Active Assignments</h2>
            </div>
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Agent</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.length === 0 ? (
                    <tr key="no-assignments">
                      <td colSpan="3" className="text-center">No active assignments</td>
                    </tr>
                  ) : (
                    assignments.map((a) => (
                      <tr key={a.assignment_id}>
                        <td>#{a.order_id}</td>
                        <td>{a.agent_name}</td>
                        <td>
                          <span className={`badge ${
                            a.assignment_status === 'ACCEPTED' ? 'badge-info' : 'badge-warning'
                          }`}>
                            {a.assignment_status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card mt-lg">
          <div className="card-header">
            <h2 className="card-title">Ready Orders (Pending Assignment)</h2>
          </div>
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Restaurant</th>
                  <th>State</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr key="no-orders">
                    <td colSpan="5" className="text-center">No pending orders</td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.order_id}>
                      <td>#{order.order_id}</td>
                      <td>{order.customer_name}</td>
                      <td>{order.restaurant_name}</td>
                      <td>
                        <span className="badge badge-warning">{order.order_state}</span>
                      </td>
                      <td>{new Date(order.created_at).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
