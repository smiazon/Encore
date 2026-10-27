const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directories exist
const uploadDirs = {
  albums: path.join(__dirname, '../uploads/albums'),
  tours: path.join(__dirname, '../uploads/tours'),
  avatars: path.join(__dirname, '../uploads/avatars'),
  seats: path.join(__dirname, '../uploads/seats')
};

Object.values(uploadDirs).forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Determine upload type from route
    // Use originalUrl which includes the full path, or path as fallback
    const url = req.originalUrl || req.path || '';
    let uploadPath;
    
    // Debug logging (remove in production)
    if (process.env.NODE_ENV === 'development') {
      console.log('Upload middleware - URL:', url, 'Path:', req.path, 'OriginalUrl:', req.originalUrl);
    }
    
    // Seat photos attached to a show rating (/api/shows/:id/seat-photo)
    if (url.includes('/seat-photo')) {
      uploadPath = uploadDirs.seats;
    // Check for admin routes first (albums/:id/image, tours/:id/image)
    // Also check for /api/admin/albums or /api/admin/tours patterns
    } else if ((url.includes('/albums/') && url.includes('/image')) || 
        (url.includes('/admin/albums/') && url.includes('/image'))) {
      uploadPath = uploadDirs.albums;
    } else if ((url.includes('/tours/') && url.includes('/image')) || 
               (url.includes('/admin/tours/') && url.includes('/image'))) {
      uploadPath = uploadDirs.tours;
    } else if (url.includes('/album/') || url.includes('/upload/album/')) {
      uploadPath = uploadDirs.albums;
    } else if (url.includes('/tour/') || url.includes('/upload/tour/')) {
      uploadPath = uploadDirs.tours;
    } else if (url.includes('/avatar') || url.includes('/upload/avatar')) {
      uploadPath = uploadDirs.avatars;
    } else {
      uploadPath = uploadDirs.avatars; // default
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Selected upload path:', uploadPath);
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-random-originalname
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, ext);
    cb(null, `${baseName}-${uniqueSuffix}${ext}`);
  }
});

// File filter - only images
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit (increased for album/tour covers)
  },
  fileFilter: fileFilter
});

module.exports = upload;

