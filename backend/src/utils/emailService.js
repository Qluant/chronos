const sentNotifications = [];

const sendEventInvitations = async ({ event, inviter, emails }) => {
  const uniqueEmails = [...new Set(
    (emails || [])
      .map((email) => String(email).trim().toLowerCase())
      .filter((email) => email && email.includes('@'))
  )];

  const records = uniqueEmails.map((recipient) => {
    const entry = {
      type: 'event_invitation',
      to: recipient,
      from: inviter.email,
      subject: `Invitation: ${event.title}`,
      eventId: String(event._id),
      startDate: event.startDate,
      sentAt: new Date().toISOString()
    };
    sentNotifications.push(entry);
    return entry;
  });

  if (process.env.NODE_ENV !== 'test' && records.length > 0) {
    process.stdout.write(`Dispatched ${records.length} event invitation(s) for "${event.title}"\n`);
  }

  return records;
};

const sendCalendarShareNotice = async ({ calendar, owner, targetEmail }) => {
  const entry = {
    type: 'calendar_share',
    to: String(targetEmail).trim().toLowerCase(),
    from: owner.email,
    subject: `${owner.name} shared calendar "${calendar.name}" with you`,
    calendarId: String(calendar._id),
    sentAt: new Date().toISOString()
  };
  sentNotifications.push(entry);

  if (process.env.NODE_ENV !== 'test') {
    process.stdout.write(`Dispatched calendar share notice to ${entry.to}\n`);
  }

  return entry;
};

const getNotificationHistory = () => sentNotifications.slice(-50);

module.exports = {
  sendEventInvitations,
  sendCalendarShareNotice,
  getNotificationHistory
};
