import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: true,
      unique: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
    },
    teacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    grossAmountInr: {
      type: Number,
      required: true,
    },
    platformFeeInr: {
      type: Number,
      required: true,
      default: 0,
    },
    netAmountInr: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    status: {
      type: String,
      enum: ['pending', 'processing', 'transferred', 'failed'],
      default: 'pending',
      index: true,
    },
    provider: {
      type: String,
      enum: ['manual_tracking', 'razorpay_route', 'razorpayx'],
      default: 'manual_tracking',
    },
    transferReference: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    transferredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

export const Payout = mongoose.model('Payout', payoutSchema);
export default Payout;
