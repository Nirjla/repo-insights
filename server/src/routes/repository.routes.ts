import { Router } from 'express';
import { RepositoryController } from '../controllers/repository.controller';
import { authenticateJwt } from '../middleware/auth.middleware';

const router = Router();
const repositoryController = new RepositoryController();

// All repository routes require authentication
router.use(authenticateJwt);

// Repository endpoints
router.get('/', repositoryController.getUserRepositories);
router.get('/:id', repositoryController.getRepositoryDetails);
router.post('/add', repositoryController.addRepository);
router.delete('/:id/remove', repositoryController.removeRepository);

export default router;