const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/chronos';
  try {
    await mongoose.connect(uri);
  } catch (err) {
    process.exit(1);
  }
};

module.exports = connectDB;
