
const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();

const app = express();
const bookRoutes = require('./routes/books');

// Middleware
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl} - ${new Date().toISOString()}`);
  next();
});

// Test Route
app.get('/', (req, res) => {
  res.send('Online Bookstore API is Running!');
});

// Book routes
app.use('/api/books', bookRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.message || 'Internal server error.',
  });
});

const startServer = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || /YOUR_|<[^>]+>/.test(mongoUri)) {
    console.error('MongoDB configuration error: MONGO_URI is missing or still contains placeholder values.');
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('MongoDB Connected Successfully!');

    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.log('MongoDB Error:', err.message);
  }
};

startServer();
