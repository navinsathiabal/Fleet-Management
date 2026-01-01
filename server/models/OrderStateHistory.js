import mongoose from 'mongoose';

const orderStateHistorySchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  state: {
    type: String,
    required: true
  },
  acknowledgedBy: {
    type: String,
    enum: ['CUSTOMER', 'RESTAURANT', 'AGENT', 'SYSTEM'],
    required: true
  },
  acknowledgedAt: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String
  }
});

export default mongoose.model('OrderStateHistory', orderStateHistorySchema);
