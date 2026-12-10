const mongoose = require('mongoose');

/**
 * Connects the Express application to MongoDB using Mongoose.
 * Reads the connection string from process.env.MONGO_URI so credentials
 * are never hardcoded in source files.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri === 'your_mongodb_connection_string') {
    console.warn(
      'MongoDB Warning: MONGO_URI is not configured in server/.env yet. Add your MongoDB Atlas URI to connect.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB Connection Error: ${error.message}`);
    return false;
  }
};

module.exports = connectDB;
