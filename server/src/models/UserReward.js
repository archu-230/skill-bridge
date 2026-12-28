import mongoose from 'mongoose';

const userRewardSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    entryType: {
      type: String,
      enum: ['teaching_points', 'badge_unlocked', 'admin_adjustment'],
      required: true,
    },
    points: {
      type: Number,
      default: 0,
    },
    activityTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      default: null,
    },
    exchangeRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ExchangeRequest',
      default: null,
    },
    badge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Badge',
      default: null,
    },
  },
  { timestamps: true }
);

userRewardSchema.index({ user: 1, createdAt: -1 });

export const UserReward = mongoose.model('UserReward', userRewardSchema);
export default UserReward;
