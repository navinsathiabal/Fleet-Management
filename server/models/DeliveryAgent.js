import mongoose from 'mongoose';

const deliveryAgentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  passwordHash: {
    type: String,
    required: true
  },
  phone: {
    type: String
  },
  maxCapacity: {
    type: Number,
    default: 1
  },
  status: {
    type: String,
    enum: ['AVAILABLE', 'BUSY', 'OFFLINE'],
    default: 'AVAILABLE'
  },
  currentLoad: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

export default mongoose.model('DeliveryAgent', deliveryAgentSchema);
