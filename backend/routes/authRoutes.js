import { Router } from 'express';
import { currentUser, login, register, updateCurrentUser } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, currentUser);
router.patch('/me', authenticate, updateCurrentUser);

export default router;
