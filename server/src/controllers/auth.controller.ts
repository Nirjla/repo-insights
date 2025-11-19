import { Request, Response } from 'express';
import { AuthService } from '../services/auth/auth.service';
import passport from 'passport';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import crypto from 'crypto';

const authService = new AuthService();

export class AuthController {
      async getCurrentUser(req: AuthenticatedRequest, res: Response) {
            try {
                  const user = await authService.getCurrentUser(req.user.id);
                  res.status(200).json({
                        success: true,
                        user
                  });
            } catch (err: any) {
                  res.status(500).json({
                        success: false,
                        message: err.message || 'Failed to update settings'
                  });
                  console.error(err)
            }
      }
      async googleAuth(req: Request, res: Response) {
            passport.authenticate('google', { scope: ['profile', 'email'] })(req, res)
      }

      async googleCallback(req: Request, res: Response) {
            passport.authenticate('google', { session: false }, (err, user) => {
                  if (err || !user) {
                        return res.redirect('/auth/failure');
                  }

                  const token = authService.generateToken(user);
                  res.redirect(`/auth/success?token=${token}`);
            })(req, res);
      }

      async githubAuth(req: Request, res: Response) {
            passport.authenticate('github', { scope: ['user:email'] })(req, res);
      }

      async githubCallback(req: Request, res: Response) {
            passport.authenticate('github', { session: false }, (err: any, user: any) => {
                  if (err || !user) {
                        return res.redirect('/auth/failure');
                  }

                  const token = authService.generateToken(user);
                  res.redirect(`/auth/success?token=${token}`);
            })(req, res);
      }

      async authSuccess(req: Request, res: Response) {
            res.status(200).json({
                  success: true,
                  message: 'Authentication successful',
                  token: req.query.token
            });
      }

      async authFailure(req: Request, res: Response) {
            res.status(401).json({
                  success: false,
                  message: 'Authentication failed'
            });
      }

      async register(req: Request, res: Response) {
            try {
                  const { name, email, password } = req.body;
                  if (!email || !password || !name) {
                        res.status(400).json({ message: 'Name, email and password are required' });
                        return
                  }
                  const user = await authService.register({ name, email, password });
                  delete (user as any).password;

                  res.status(201).json({
                        success: true,
                        message: 'User registered successfully',
                        user,
                  });
            } catch (error: any) {
                  res.status(400).json({
                        success: false,
                        message: error.message || 'Registration failed'
                  });
            }
      }

      async login(req: Request, res: Response) {
            try {
                  const { email, password } = req.body;

                  if (!email || !password) {
                        res.status(400).json({ message: 'Email and password are required' });
                        return
                  }

                  const { user, token } = await authService.login({ email, password });

                  res.status(200).json({
                        success: true,
                        message: 'Login successful',
                        user,
                        token
                  });
            } catch (error: any) {
                  res.status(401).json({
                        success: false,
                        message: error.message || 'Login failed'
                  });
            }
      }

      async updateSettings(req: AuthenticatedRequest, res: Response) {
            try {
                  const { name, email, githubAccessToken } = req.body;
                  const user = await authService.updateSettings(req.user.id, name, email, githubAccessToken);
                  res.status(200).json({
                        success: true,
                        message: 'Settings updated successfully',
                        user
                  });
            } catch (error: any) {
                  res.status(500).json({
                        success: false,
                        message: error.message || 'Failed to update settings'
                  });
            }
      }
}