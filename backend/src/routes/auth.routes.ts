import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import { db } from '../services/database.service';

const router = Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRY = '24h';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '305744147648-7ui04qn7cpj9t1n2f5cc0ck4t8o8aqbj.apps.googleusercontent.com';

/**
 * Verify Google ID token
 */
async function verifyGoogleToken(token: string): Promise<{
  email: string;
  name: string;
  picture?: string;
  sub: string;
} | null> {
  try {
    console.log('Verifying Google token...');
    // Verify with Google's tokeninfo endpoint
    const response = await axios.get(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${token}`
    );

    const payload = response.data;
    console.log('Google tokeninfo response:', { email: payload.email, aud: payload.aud });

    // Verify audience matches our client ID
    if (payload.aud !== GOOGLE_CLIENT_ID) {
      console.error('Token audience mismatch. Expected:', GOOGLE_CLIENT_ID, 'Got:', payload.aud);
      return null;
    }

    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      sub: payload.sub
    };
  } catch (error: any) {
    console.error('Google token verification failed:', error.response?.data || error.message);
    return null;
  }
}

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if user exists
    const existingUser = await db.getUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const user = await db.createUser({
      id: `user_${Date.now()}`,
      email,
      passwordHash,
      firstName,
      lastName,
    });

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        kycVerified: user.kycVerified
      },
      token
    });
  } catch (error: any) {
    console.error('Registration error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/auth/google
 * Login/Register with Google OAuth
 */
router.post('/google', async (req: Request, res: Response) => {
  try {
    const { token: googleToken } = req.body;
    console.log('Google login attempt received, token length:', googleToken?.length || 0);

    if (!googleToken) {
      console.log('No token provided');
      return res.status(400).json({ error: 'Google token required' });
    }

    // Verify the Google token
    const googleUser = await verifyGoogleToken(googleToken);
    console.log('Google verification result:', googleUser ? 'success' : 'failed');
    if (!googleUser) {
      return res.status(401).json({ error: 'Invalid Google token' });
    }

    // Check if user exists
    let user = await db.getUserByEmail(googleUser.email);

    if (!user) {
      // Create new user with Google info
      const nameParts = googleUser.name.split(' ');
      const firstName = nameParts[0] || 'User';
      const lastName = nameParts.slice(1).join(' ') || '';

      // Create user without password (Google OAuth)
      user = await db.createUser({
        id: `user_${Date.now()}`,
        email: googleUser.email,
        passwordHash: '', // No password for Google users
        firstName,
        lastName,
      });
    }

    // Generate JWT token
    const jwtToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        kycVerified: user.kycVerified,
        picture: googleUser.picture
      },
      token: jwtToken
    });
  } catch (error: any) {
    console.error('Google login error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await db.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRY }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        kycVerified: user.kycVerified
      },
      token
    });
  } catch (error: any) {
    console.error('Login error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const user = await db.getUserById(decoded.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      kycVerified: user.kycVerified
    });
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    console.error('Auth error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/auth/kyc/submit
 * Submit KYC documents (placeholder)
 */
router.post('/kyc/submit', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    // In production, integrate with KYC provider (Onfido, Jumio, etc.)
    res.json({
      status: 'pending',
      message: 'KYC documents submitted for review. Verification usually takes 1-2 business days.',
      submittedAt: new Date().toISOString()
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
