// middleware/authMiddleware.js

const jwt = require('jsonwebtoken');

// Middleware to check for a valid JWT (authentication)
exports.protect = (req, res, next) => {
  let token;

  // 1. Check if token exists in Authorization header: "Bearer TOKEN"
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      // 2. Verify token using the secret key from .env
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // 3. Attach the user data (including role) to the request object
      // This user object can be accessed in subsequent controllers (e.g., req.user.role)
      req.user = decoded; 

      next(); // Proceed to the next middleware or route handler

    } catch (error) {
      console.error(error);
      return res.status(401).json({ message: 'Not authorized, token failed or expired.' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized, no token found.' });
  }
};

// Middleware to check if the user is a 'municipal' staff (authorization)
exports.admin = (req, res, next) => {
    // Check the role property we attached in the 'protect' middleware
    if (req.user && req.user.role === 'municipal') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as municipal staff.' });
    }
};