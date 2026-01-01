import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import './AgentDashboard.css';

const AgentDashboard = () => {
  const [assignments, setAssignments] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();

    const ws = new WebSocket('ws://localhost:5000');

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'NEW_ASSIGNMENT' || data.type === 'ORDER_UPDATE') {
        fetchAssignments();
      }
    };

    return () => ws.close();
  }, []);

  const fetchData = async () => {
    await Promise.all([fetchAssignments(), fetchStats()]);
    setLoading(false);
  };

  const fetchAssignments = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/agents/assignments');
      setAssignments(response.data);
    } catch (error) {
      console.error('Failed to fetch assignments:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/agents/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const handleAccept = async (assignmentId) => {
    try {
      await axios.post(`http://localhost:5000/api/agents/assignments/${assignmentId}/accept`);
      await fetchAssignments();
      await fetchStats();
    } catch (error) {
      alert('Failed to accept order');
    }
  };

  const handleReject = async (assignmentId, reason) => {
    try {
      await axios.post(`http://localhost:5000/api/agents/assignments/${assignmentId}/reject`, { reason });
      await fetchAssignments();
      await fetchStats();
    } catch (error) {
      alert('Failed to reject order');
    }
  };

  const handleComplete = async (assignmentId) => {
    try {
      await axios.post(`http://localhost:5000/api/agents/assignments/${assignmentId}/complete`);
      await fetchAssignments();
      await fetchStats();
    } catch (error) {
      alert('Failed to complete order');
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </>
    );
  }

  const pendingOrders = assignments.filter(a => a.assignment_status === 'ASSIGNED');
  const activeOrders = assignments.filter(a => a.assignment_status === 'ACCEPTED');

  return (
    <>
      <Navbar />
      <div className="agent-dashboard">
        {/* Header Section */}
        <div className="dashboard-header">
          <div className="header-left">
            <h1 className="dashboard-title">Dashboard</h1>
            <p className="dashboard-subtitle">Manage your deliveries</p>
          </div>
          <div className="stats-row">
            <div className="stat-badge">
              <span className="stat-label">Active</span>
              <span className="stat-value">{stats?.active_deliveries || 0}</span>
            </div>
            <div className="stat-badge">
              <span className="stat-label">Completed</span>
              <span className="stat-value">{stats?.total_deliveries || 0}</span>
            </div>
          </div>
        </div>

        {/* Ready Orders Section */}
        {pendingOrders.length > 0 && (
          <div className="section">
            <h2 className="section-title">Ready Orders</h2>
            <div className="orders-grid">
              {pendingOrders.map((order) => (
                <OrderCard
                  key={order.assignment_id}
                  order={order}
                  onAccept={handleAccept}
                  onReject={handleReject}
                  type="pending"
                />
              ))}
            </div>
          </div>
        )}

        {/* Active Deliveries */}
        {activeOrders.length > 0 && (
          <div className="section">
            <h2 className="section-title">Active Deliveries</h2>
            <div className="orders-grid">
              {activeOrders.map((order) => (
                <OrderCard
                  key={order.assignment_id}
                  order={order}
                  onComplete={handleComplete}
                  type="active"
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {assignments.length === 0 && (
          <div className="empty-state">
            <h3>No Active Orders</h3>
            <p>New delivery assignments will appear here</p>
          </div>
        )}
      </div>
    </>
  );
};

const OrderCard = ({ order, onAccept, onReject, onComplete, type }) => {
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const handleRejectClick = () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason');
      return;
    }
    onReject(order.assignment_id, rejectReason);
    setShowRejectDialog(false);
    setRejectReason('');
  };

  return (
    <div className={`order-card ${type === 'pending' ? 'order-card-pending' : 'order-card-active'}`}>
      <div className="order-header">
        <div className="order-number">#{order.order_id.toString().slice(-6)}</div>
        <div className="order-status">
          <span className={`status-dot ${type === 'pending' ? 'status-pending' : 'status-active'}`}></span>
          <span className="status-text">{type === 'pending' ? 'Pending' : 'In Progress'}</span>
        </div>
      </div>

      <div className="order-details">
        <div className="detail-row">
          <span className="detail-label">Customer</span>
          <span className="detail-value">{order.customer_name}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Phone</span>
          <span className="detail-value">{order.customer_phone}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Time</span>
          <span className="detail-value">{new Date(order.assigned_at).toLocaleTimeString()}</span>
        </div>
      </div>

      {type === 'pending' && (
        <div className="order-actions">
          <button className="btn-accept" onClick={() => onAccept(order.assignment_id)}>
            Accept
          </button>
          <button className="btn-reject" onClick={() => setShowRejectDialog(true)}>
            Reject
          </button>
        </div>
      )}

      {type === 'active' && (
        <div className="order-actions">
          <button className="btn-complete" onClick={() => onComplete(order.assignment_id)}>
            Mark Delivered
          </button>
        </div>
      )}

      {showRejectDialog && (
        <div className="reject-dialog">
          <textarea
            className="reject-input"
            placeholder="Reason for rejection..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows="2"
          />
          <div className="reject-actions">
            <button className="btn-confirm-reject" onClick={handleRejectClick}>
              Confirm
            </button>
            <button className="btn-cancel" onClick={() => setShowRejectDialog(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentDashboard;
