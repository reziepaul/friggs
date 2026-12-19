import { Router } from 'express';
import { createService, getService, listServices } from '../controllers/services.js';

const router = Router();
router.post('/', createService);
router.get('/', listServices);
router.get('/:id', getService);

export default router;
