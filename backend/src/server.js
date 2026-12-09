require('dotenv').config({ quiet: true });
const app = require('./app');
const { connectDB } = require('./config/db');
const { startReminderEmailScheduler } = require('./utils/reminderScheduler');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (process.env.NODE_ENV !== 'test') {
      await connectDB();
      startReminderEmailScheduler();
    }
    app.listen(PORT, () => {
      process.stdout.write(`Server running on port ${PORT}\n`);
    });
  } catch (err) {
    process.stderr.write(`Failed to start server: ${err.message}\n`);
    process.exit(1);
  }
};

startServer();
