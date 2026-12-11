import { Router } from 'express';
import { createSubmission, downloadSubmissionFile, listSubmissions } from '../controllers/submissionController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload, { validateFileContent } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);
router.get('/', listSubmissions);
router.post('/', authorize('Student'), upload.single('file'), validateFileContent, createSubmission);
router.get('/:id/file', downloadSubmissionFile);

export default router;
