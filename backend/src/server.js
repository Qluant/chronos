require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'test') {
  connectDB();
}

app.listen(PORT, () => {
  process.stdout.write(`Server running on port ${PORT}\n`);
});
