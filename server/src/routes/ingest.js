import { Router } from 'express';
import { ingestEvent } from '../controllers/ingest.js';

const router = Router();
router.post('/', ingestEvent);

export default router;
