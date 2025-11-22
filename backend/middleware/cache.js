const redis = require('redis');

// Redis client (optional - will work without Redis if not configured)
let redisClient = null;

// Initialize Redis client if REDIS_URL is provided
if (process.env.REDIS_URL) {
  try {
    redisClient = redis.createClient({
      url: process.env.REDIS_URL
    });

    redisClient.on('error', (err) => {
      console.error('Redis Client Error:', err);
      redisClient = null; // Disable caching on error
    });

    redisClient.connect().then(() => {
      console.log('Redis connected successfully');
    }).catch((err) => {
      console.error('Redis connection failed:', err);
      redisClient = null;
    });
  } catch (error) {
    console.error('Redis initialization error:', error);
    redisClient = null;
  }
}

// Cache middleware
const cache = (duration = 60) => {
  return async (req, res, next) => {
    // Only cache GET requests
    if (req.method !== 'GET' || !redisClient) {
      return next();
    }

    // Generate cache key from request
    const cacheKey = `cache:${req.originalUrl || req.url}`;

    try {
      // Try to get from cache
      const cached = await redisClient.get(cacheKey);
      
      if (cached) {
        return res.json(JSON.parse(cached));
      }

      // If not in cache, intercept the response
      const originalJson = res.json.bind(res);
      res.json = function(data) {
        // Store in cache (fire and forget)
        redisClient.setEx(cacheKey, duration, JSON.stringify(data))
          .catch(err => console.error('Cache set error:', err));
        
        // Send response
        return originalJson(data);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      next(); // Continue without caching on error
    }
  };
};

// Invalidate cache by pattern
const invalidateCache = async (pattern) => {
  if (!redisClient) return;
  
  try {
    const keys = await redisClient.keys(`cache:${pattern}*`);
    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  } catch (error) {
    console.error('Cache invalidation error:', error);
  }
};

module.exports = {
  cache,
  invalidateCache,
  redisClient
};

