import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticateJwt } from '../middleware/auth.middleware';

const authController = new AuthController();
const router = Router();
router.get('/me', authenticateJwt, authController.getCurrentUser);
router.get('/google', authController.googleAuth);
router.get('/google/callback', authController.googleCallback);
router.get('/github', authController.githubAuth);
router.get('/github/callback', authController.githubCallback);
router.get('/success', authController.authSuccess);
router.get('/failure', authController.authFailure);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/settings', authenticateJwt, authController.updateSettings);

export default router;