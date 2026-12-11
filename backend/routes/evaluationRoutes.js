import { Router } from 'express';
import { listEvaluations, saveEvaluation } from '../controllers/evaluationController.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

router.use(authenticate);
router.get('/', listEvaluations);
router.post('/:submissionId', authorize('Faculty'), saveEvaluation);

export default router;
