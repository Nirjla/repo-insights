// src/routes/health.routes.ts
import { Router } from 'express';
import { HealthController } from '../controllers/health.controller';
import { authenticateJwt } from '../middleware/auth.middleware';

const router = Router();
const healthController = new HealthController();

// All health routes require authentication
router.use(authenticateJwt);

// Health endpoints
router.get('/repositories/:id/health/scan-results', healthController.scanResults)
router.get('/repositories/:id/health/scan-dependencies', healthController.scanDependencies);
router.get('/repositories/:id/health/vulnerabilities', healthController.getVulnerabilityDetails);
router.get('/repositories/:id/health/outdated-dependencies', healthController.getOutdatedDependencies);
router.get('/repositories/:id/health/update-recommendations', healthController.getUpdateRecommendations);
export default router;