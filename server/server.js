const dotenv = require('dotenv');
dotenv.config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const collaborationRoutes = require('./routes/collaborationRoutes');
const developerRoutes = require('./routes/developerRoutes');
const healthRoutes = require('./routes/healthRoutes');
const joinRequestRoutes = require('./routes/joinRequestRoutes');
const profileRoutes = require('./routes/profileRoutes');
const projectRoutes = require('./routes/projectRoutes');
const teamRoutes = require('./routes/teamRoutes');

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
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/developers', developerRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/collaborations', collaborationRoutes);
app.use('/api', joinRequestRoutes);

// Handle malformed JSON request bodies cleanly
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON format in request body.',
    });
  }
  return next(err);
});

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
