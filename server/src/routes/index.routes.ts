import { Router } from 'express';
import authRoutes from './auth.routes';
import repositoryRoutes from './repository.routes';
import healthRoutes from './health.routes';
import vulnerabilityRoutes from './vulnerability.routes'
const router = Router();
router.use('/auth', authRoutes);
router.use('/repositories', repositoryRoutes);
router.use('/', healthRoutes);
router.use('/vulnerabilities', vulnerabilityRoutes)
export default router;