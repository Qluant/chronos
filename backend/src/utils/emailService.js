const nodemailer = require('nodemailer');

const sentNotifications = [];
let cachedTransporter = null;
let transporterMode = 'uninitialized';

const getTransporter = async () => {
  if (process.env.NODE_ENV === 'test') {
    return null;
  }
  if (cachedTransporter) {
    return cachedTransporter;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    cachedTransporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: SMTP_SECURE === 'true',
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      }
    });
    transporterMode = 'smtp';
    return cachedTransporter;
  }

  if (transporterMode === 'fallback') {
    return null;
  }

  try {
    const testAccount = await nodemailer.createTestAccount();
    cachedTransporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass
      }
    });
    transporterMode = 'ethereal';
    return cachedTransporter;
  } catch (err) {
    transporterMode = 'fallback';
    return null;
  }
};

const dispatchMail = async ({ to, subject, text, html }) => {
  const from = process.env.SMTP_FROM || 'Plan It <no-reply@planit.local>';
  const transporter = await getTransporter();
  if (!transporter) {
    return { delivered: false, previewUrl: null };
  }

  try {
    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html
    });
    const previewUrl = transporterMode === 'ethereal'
      ? nodemailer.getTestMessageUrl(info) || null
      : null;
    return { delivered: true, previewUrl };
  } catch (err) {
    return { delivered: false, previewUrl: null };
  }
};

const sendEventInvitations = async ({ event, inviter, emails }) => {
  const uniqueEmails = [...new Set(
    (emails || [])
      .map((email) => String(email).trim().toLowerCase())
      .filter((email) => email && email.includes('@'))
  )];

  const records = [];
  for (const recipient of uniqueEmails) {
    const startText = new Date(event.startDate).toLocaleString();
    const subject = `Invitation: ${event.title}`;
    const text = `${inviter.name || inviter.email} invited you to "${event.title}" (${event.type}) on ${startText}.`;
    const html = `<p><strong>${inviter.name || inviter.email}</strong> invited you to <strong>${event.title}</strong> (${event.type}).</p><p>When: ${startText}</p>${event.location ? `<p>Location: ${event.location}</p>` : ''}${event.description ? `<p>${event.description}</p>` : ''}`;

    const mailResult = await dispatchMail({
      to: recipient,
      subject,
      text,
      html
    });

    const entry = {
      type: 'event_invitation',
      to: recipient,
      from: inviter.email,
      subject,
      eventId: String(event._id),
      startDate: event.startDate,
      delivered: mailResult.delivered,
      previewUrl: mailResult.previewUrl,
      sentAt: new Date().toISOString()
    };
    sentNotifications.push(entry);
    records.push(entry);
  }

  if (process.env.NODE_ENV !== 'test' && records.length > 0) {
    process.stdout.write(`Dispatched ${records.length} event invitation(s) for "${event.title}"\n`);
  }

  return records;
};

const sendCalendarShareNotice = async ({ calendar, owner, targetEmail }) => {
  const recipient = String(targetEmail).trim().toLowerCase();
  const subject = `${owner.name} shared calendar "${calendar.name}" with you`;
  const text = `${owner.name} (${owner.email}) shared the calendar "${calendar.name}" with you on Plan It.`;
  const html = `<p><strong>${owner.name}</strong> (${owner.email}) shared the calendar <strong>${calendar.name}</strong> with you on Plan It.</p>`;

  const mailResult = await dispatchMail({
    to: recipient,
    subject,
    text,
    html
  });

  const entry = {
    type: 'calendar_share',
    to: recipient,
    from: owner.email,
    subject,
    calendarId: String(calendar._id),
    delivered: mailResult.delivered,
    previewUrl: mailResult.previewUrl,
    sentAt: new Date().toISOString()
  };
  sentNotifications.push(entry);

  if (process.env.NODE_ENV !== 'test') {
    process.stdout.write(`Dispatched calendar share notice to ${entry.to}\n`);
  }

  return entry;
};

const sendEventReminderEmail = async ({ event, recipientEmail }) => {
  const recipient = String(recipientEmail).trim().toLowerCase();
  const startText = new Date(event.startDate).toLocaleString();
  const subject = `Reminder: ${event.title}`;
  const text = `Upcoming ${event.type}: "${event.title}" starts at ${startText}.`;
  const html = `<p>Upcoming ${event.type}: <strong>${event.title}</strong></p><p>Starts at: ${startText}</p>${event.location ? `<p>Location: ${event.location}</p>` : ''}`;

  const mailResult = await dispatchMail({
    to: recipient,
    subject,
    text,
    html
  });

  const entry = {
    type: 'event_reminder',
    to: recipient,
    from: process.env.SMTP_FROM || 'no-reply@planit.local',
    subject,
    eventId: String(event._id),
    startDate: event.startDate,
    delivered: mailResult.delivered,
    previewUrl: mailResult.previewUrl,
    sentAt: new Date().toISOString()
  };
  sentNotifications.push(entry);
  return entry;
};

const getNotificationHistory = () => sentNotifications.slice(-50);

module.exports = {
  sendEventInvitations,
  sendCalendarShareNotice,
  sendEventReminderEmail,
  getNotificationHistory
};
