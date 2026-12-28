import { Session } from '../models/Session.js';
import { createNotification } from './notification.service.js';

const ONE_HOUR_MS = 60 * 60 * 1000;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;

export const dispatchUpcomingSessionReminders = async (io) => {
  try {
    const now = new Date();
    const soon = new Date(now.getTime() + ONE_HOUR_MS);

    const sessions = await Session.find({
      reminderSent: false,
      scheduledAt: { $gt: now, $lte: soon },
    }).populate('skill', 'name');

    for (const session of sessions) {
      const timeText = session.scheduledAt.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      });

      for (const participantId of session.participants) {
        await createNotification(io, {
          recipient: participantId,
          type: 'upcoming_session',
          title: `Reminder: ${session.title}`,
          message: `Your online learning session starts soon (${timeText}).`,
          link: '/sessions',
          metadata: { sessionId: session._id, meetingLink: session.meetingLink },
        });
      }

      session.reminderSent = true;
      await session.save();
    }
  } catch (error) {
    console.error('[SessionReminder] Error checking upcoming sessions:', error.message);
  }
};

export const startSessionReminderScheduler = (io) => {
  const timer = setInterval(() => {
    dispatchUpcomingSessionReminders(io);
  }, CHECK_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
};
