import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: [800, 'Feedback cannot exceed 800 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

reviewSchema.index({ reviewee: 1, createdAt: -1 });

export const Review = mongoose.model('Review', reviewSchema);
export default Review;
