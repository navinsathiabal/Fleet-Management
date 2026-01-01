import mongoose from 'mongoose';

const deliveryAssignmentSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'DeliveryAgent',
    required: true
  },
  assignmentStatus: {
    type: String,
    enum: ['ASSIGNED', 'ACCEPTED', 'REJECTED', 'COMPLETED'],
    default: 'ASSIGNED'
  },
  assignedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  rejectedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  }
}, {
  timestamps: true
});

export default mongoose.model('DeliveryAssignment', deliveryAssignmentSchema);
