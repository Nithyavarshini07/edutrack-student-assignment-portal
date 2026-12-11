import { Router } from 'express';
import { listStudents } from '../controllers/studentController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/students', authenticate, authorize('Faculty'), listStudents);

export default router;
