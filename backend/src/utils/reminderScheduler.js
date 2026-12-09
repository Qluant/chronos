const Event = require('../models/Event');
const { sendEventReminderEmail } = require('./emailService');

const processUpcomingReminderEmails = async () => {
  const now = new Date();
  const horizon = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const candidates = await Event.find({
    type: { $in: ['reminder', 'arrangement'] },
    reminderEmailSent: { $ne: true },
    startDate: { $gte: new Date(now.getTime() - 5 * 60 * 1000), $lte: horizon }
  }).populate('creatorId', 'email name');

  for (const event of candidates) {
    const leadMs = (event.remindMinutesBefore ?? 15) * 60 * 1000;
    const triggerTime = new Date(event.startDate).getTime() - leadMs;
    if (now.getTime() >= triggerTime) {
      const recipients = new Set();
      if (event.creatorId && event.creatorId.email) {
        recipients.add(event.creatorId.email);
      }
      for (const attendee of event.attendees || []) {
        if (attendee.status !== 'declined' && attendee.email) {
          recipients.add(attendee.email);
        }
      }
      for (const email of recipients) {
        await sendEventReminderEmail({ event, recipientEmail: email });
      }
      event.reminderEmailSent = true;
      await event.save();
    }
  }
};

const startReminderEmailScheduler = () => {
  const intervalId = setInterval(() => {
    processUpcomingReminderEmails().catch(() => {});
  }, 60000);
  if (typeof intervalId.unref === 'function') {
    intervalId.unref();
  }
  return intervalId;
};

module.exports = {
  processUpcomingReminderEmails,
  startReminderEmailScheduler
};
