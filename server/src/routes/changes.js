import { Router } from 'express';
import { getChange, listChanges, reviewChange } from '../controllers/changes.js';

const router = Router();
router.get('/', listChanges);
router.get('/:id', getChange);
router.patch('/:id/review', reviewChange);
export default router;
