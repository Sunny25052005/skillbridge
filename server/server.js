const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const healthRoutes = require('./routes/healthRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to MongoDB Atlas
connectDB();

// Core middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// API routes
app.use('/api/health', healthRoutes);

// Root route for quick verification
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the SkillBridge API',
  });
});

app.listen(PORT, () => {
  console.log(
    `SkillBridge server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`
  );
});
