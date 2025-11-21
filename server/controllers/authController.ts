import { Request, Response } from 'express';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { users } from '../../shared/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Database connection
const client = postgres(process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5433/trainticket');
const db = drizzle(client);

// User Registration
export const registerUser = async (req: Request, res: Response) => {
  try {
    console.log('Registration request received:', req.body);
    const { username, email, password, phoneNumber, firstName, lastName } = req.body;

    // Validation
    if (!username || !email || !password || !phoneNumber || !firstName) {
      return res.status(400).json({ 
        error: 'Missing required fields: username, email, password, phoneNumber, firstName' 
      });
    }

    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (existingUser.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    // Check if email already exists
    const existingEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existingEmail.length > 0) {
      return res.status(400).json({ error: 'Email already exists' });
    }

    // Hash password
    const saltRounds = 10;
    const salt = await bcrypt.genSalt(saltRounds);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const newUser = await db.insert(users).values({
      username,
      email,
      passwordHash,
      salt,
      phoneNumber,
      firstName,
      lastName: lastName || null,
      isActive: true,
      isEmailVerified: false,
      isPhoneVerified: false,
      walletBalance: '0.00'
    }).returning({
      userID: users.userID,
      username: users.username,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      phoneNumber: users.phoneNumber,
      createdAt: users.createdAt
    });

    if (newUser.length === 0) {
      return res.status(500).json({ error: 'Failed to create user' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userID: newUser[0].userID, 
        username: newUser[0].username,
        email: newUser[0].email 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: newUser[0],
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// User Login
export const loginUser = async (req: Request, res: Response) => {
  try {
    console.log('Login request received:', req.body);
    const { username, password } = req.body;

    // Validation
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Find user by username
    const user = await db.select().from(users).where(eq(users.username, username)).limit(1);
    if (user.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const userData = user[0];

    // Check if user is active
    if (!userData.isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, userData.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Update last login
    await db.update(users)
      .set({ lastLoginAt: new Date() })
      .where(eq(users.userID, userData.userID));

    // Generate JWT token
    const token = jwt.sign(
      { 
        userID: userData.userID, 
        username: userData.username,
        email: userData.email 
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '24h' }
    );

    // Return user data (excluding sensitive info)
    const { passwordHash, salt, ...safeUserData } = userData;

    res.json({
      message: 'Login successful',
      user: safeUserData,
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get User Profile
export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const user = req.user;
    
    // Get fresh user data from database
    const userData = await db.select().from(users).where(eq(users.userID, user.userID)).limit(1);
    if (userData.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Return user data (excluding sensitive info)
    const { passwordHash, salt, ...safeUserData } = userData[0];
    
    res.json({
      user: safeUserData
    });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// JWT Authentication Middleware
export const authenticateToken = async (req: Request, res: Response, next: any) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
    
    // Get user from database
    const userData = await db.select().from(users).where(eq(users.userID, decoded.userID)).limit(1);
    if (userData.length === 0) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Check if user is still active
    if (!userData[0].isActive) {
      return res.status(401).json({ error: 'Account is deactivated' });
    }

    // Add user to request object
    req.user = userData[0];
    next();

  } catch (error) {
    console.error('Token verification error:', error);
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
};