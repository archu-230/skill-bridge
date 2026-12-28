// Configurable reward point values — manage centrally here or via admin settings later.
// Points are awarded ONLY for teaching activities (never for ordinary learning).
export const REWARD_CONFIG = {
  pointsPerTeachingSession: Number(process.env.POINTS_PER_TEACHING_SESSION) || 50,
  pointsPerPaidTeachingBooking: Number(process.env.POINTS_PER_PAID_TEACHING_BOOKING) || 75,
};
