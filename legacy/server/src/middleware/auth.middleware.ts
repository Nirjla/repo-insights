import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth/auth.service';

const authService = new AuthService();

export interface AuthenticatedRequest extends Request {
      user?: any;
}

export const authenticateJwt = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
            const authHeader = req.headers.authorization;

            if (!authHeader) {
                  res.status(401).json({ message: 'Authentication token is missing' });
                  return
            }

            if (!authHeader.startsWith('Bearer ')) {
                  res.status(401).json({ message: 'Authentication token format is incorrect' });
                  return
            }

            const token = authHeader.split(' ')[1];
            console.log('token', token);

            // Verify the token
            const user = await authService.verifyToken(token);

            if (!user) {
                  res.status(401).json({ message: 'Invalid or expired token' });
                  return
            }

            req.user = user;
            next();
      } catch (error) {
            console.error('Authentication error:', error);
            res.status(401).json({ message: 'Authentication failed' });
      }
};
