const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const albumRoutes = require('./routes/albums');
const tourRoutes = require('./routes/tours');
const voteRoutes = require('./routes/vote');
const userRoutes = require('./routes/users');
const commentRoutes = require('./routes/comments');
const favoriteRoutes = require('./routes/favorites');
const uploadRoutes = require('./routes/upload');
const adminRoutes = require('./routes/admin');
const recommendationRoutes = require('./routes/recommendations');
const socialRoutes = require('./routes/social');
const trackRatingsRoutes = require('./routes/track-ratings');
const tourRatingsRoutes = require('./routes/tour-ratings');
const showRoutes = require('./routes/shows');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files (uploaded images)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api', authRoutes);
app.use('/api', albumRoutes);
app.use('/api', tourRoutes);
app.use('/api', voteRoutes);
app.use('/api', userRoutes);
app.use('/api', commentRoutes);
app.use('/api', favoriteRoutes);
app.use('/api', uploadRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api', socialRoutes);
app.use('/api', trackRatingsRoutes);
app.use('/api', tourRatingsRoutes);
app.use('/api', showRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

