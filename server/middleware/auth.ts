import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';

export interface AuthRequest extends Request {
  user?: { userId: number; email: string };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      console.log('Authentication failed: No token provided');
      return res.status(401).json({ success: false, message: 'No token provided' });
    }

    const decoded = verifyToken(token);
    
    if (!decoded) {
      console.log('Authentication failed: Invalid or expired token');
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    req.user = decoded;
    console.log('Authentication successful for user:', decoded.userId);
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({ success: false, message: 'Authentication failed' });
  }
};

export const isAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  // Add admin check logic here based on your user roles
  // For now, allowing all authenticated users
  next();
};