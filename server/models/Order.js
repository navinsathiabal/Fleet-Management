import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  orderState: {
    type: String,
    enum: ['CREATED', 'ACCEPTED', 'READY', 'ASSIGNED', 'DELIVERED', 'CANCELLED'],
    default: 'CREATED'
  },
  completedAt: {
    type: Date
  }
}, {
  timestamps: true
});

export default mongoose.model('Order', orderSchema);
