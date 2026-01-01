import { useState } from 'react';

const OrderCard = ({ assignment, onAccept, onReject, onComplete }) => {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    setLoading(true);
    await onAccept(assignment.assignment_id);
    setLoading(false);
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }
    setLoading(true);
    await onReject(assignment.assignment_id, rejectReason);
    setShowRejectForm(false);
    setRejectReason('');
    setLoading(false);
  };

  const handleComplete = async () => {
    setLoading(true);
    await onComplete(assignment.assignment_id);
    setLoading(false);
  };

  const getStatusBadge = () => {
    switch (assignment.assignment_status) {
      case 'ASSIGNED':
        return <span className="badge badge-warning">New Assignment</span>;
      case 'ACCEPTED':
        return <span className="badge badge-info">In Progress</span>;
      case 'COMPLETED':
        return <span className="badge badge-success">Completed</span>;
      default:
        return <span className="badge badge-neutral">{assignment.assignment_status}</span>;
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="card animate-fade-in">
      <div className="card-header">
        <div>
          <h3 className="card-title">Order #{assignment.order_id}</h3>
          <p style={{ color: 'var(--color-text-tertiary)', fontSize: 'var(--font-size-sm)' }}>
            Assigned: {formatTime(assignment.assigned_at)}
          </p>
        </div>
        {getStatusBadge()}
      </div>

      <div className="card-body">
        <div style={{ display: 'grid', gap: 'var(--space-md)' }}>
          <div>
            <p style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 'var(--space-xs)' }}>
              Customer
            </p>
            <p>{assignment.customer_name}</p>
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-tertiary)' }}>
              {assignment.customer_phone}
            </p>
          </div>

          <div>
            <p style={{ fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 'var(--space-xs)' }}>
              Order Status
            </p>
            <p>{assignment.order_state}</p>
          </div>
        </div>

        {assignment.assignment_status === 'ASSIGNED' && (
          <div style={{ marginTop: 'var(--space-lg)', display: 'flex', gap: 'var(--space-md)' }}>
            <button
              onClick={handleAccept}
              disabled={loading}
              className="btn btn-success"
              style={{ flex: 1 }}
            >
              Accept Order
            </button>
            <button
              onClick={() => setShowRejectForm(!showRejectForm)}
              disabled={loading}
              className="btn btn-danger"
              style={{ flex: 1 }}
            >
              Reject
            </button>
          </div>
        )}

        {showRejectForm && (
          <div style={{ marginTop: 'var(--space-md)' }} className="animate-fade-in">
            <div className="form-group">
              <label className="form-label">Reason for Rejection</label>
              <textarea
                className="form-textarea"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Please provide a reason..."
                rows="3"
              />
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-md)' }}>
              <button
                onClick={handleReject}
                disabled={loading}
                className="btn btn-danger btn-sm"
              >
                Confirm Rejection
              </button>
              <button
                onClick={() => setShowRejectForm(false)}
                className="btn btn-secondary btn-sm"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {assignment.assignment_status === 'ACCEPTED' && (
          <div style={{ marginTop: 'var(--space-lg)' }}>
            <button
              onClick={handleComplete}
              disabled={loading}
              className="btn btn-success w-full"
            >
              Mark as Delivered
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderCard;
