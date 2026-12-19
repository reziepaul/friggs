import { Router } from 'express';
import { getDigest, getOverview } from '../controllers/reports.js';

const router = Router();
router.get('/overview', getOverview);
router.get('/digest', getDigest);
export default router;
