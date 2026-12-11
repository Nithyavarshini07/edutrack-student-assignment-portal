import { Router } from 'express';
import { createAnnouncement, listAnnouncements } from '../controllers/announcementController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', listAnnouncements);
router.post('/', authorize('Faculty'), createAnnouncement);

export default router;
