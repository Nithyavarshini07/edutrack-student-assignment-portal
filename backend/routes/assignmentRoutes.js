import { Router } from 'express';
import { createAssignment, deleteAssignment, downloadAssignmentAttachment, getAssignment, listAssignments, updateAssignment } from '../controllers/assignmentController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import upload, { validateFileContent } from '../middleware/upload.js';

const router = Router();

router.use(authenticate);
router.get('/', listAssignments);
router.post('/', authorize('Faculty'), upload.single('attachment'), validateFileContent, createAssignment);
router.get('/:id/attachment', downloadAssignmentAttachment);
router.get('/:id', getAssignment);
router.patch('/:id', authorize('Faculty'), upload.single('attachment'), validateFileContent, updateAssignment);
router.delete('/:id', authorize('Faculty'), deleteAssignment);

export default router;
