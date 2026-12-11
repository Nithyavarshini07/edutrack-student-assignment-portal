import Evaluation from '../models/Evaluation.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import asyncHandler from '../middleware/asyncHandler.js';
import HttpError from '../middleware/HttpError.js';
import { readObjectId, readNumber, readText } from '../middleware/validation.js';

export const listEvaluations = asyncHandler(async (request, response) => {
  let evaluations;
  if (request.user.role === 'Student') {
    const submissions = await Submission.find({ student: request.user.id }).distinct('_id');
    evaluations = await Evaluation.find({ submission: { $in: submissions } })
      .sort({ evaluatedAt: -1 })
      .populate('faculty', 'name')
      .populate({
        path: 'submission',
        populate: { path: 'assignment', select: 'title subject maxMarks' },
      });
  } else {
    evaluations = await Evaluation.find({ faculty: request.user.id })
      .sort({ evaluatedAt: -1 })
      .populate('faculty', 'name')
      .populate({
        path: 'submission',
        populate: [
          { path: 'student', select: 'name identifier' },
          { path: 'assignment', select: 'title subject maxMarks' },
        ],
      });
  }
  response.status(200).json({ evaluations });
});

export const saveEvaluation = asyncHandler(async (request, response) => {
  const submissionId = readObjectId(request.params.submissionId, 'Submission ID');
  const marksAwarded = readNumber(request.body, 'marksAwarded', { min: 0, max: 10000 });
  const feedback = readText(request.body, 'feedback', { required: false, max: 3000 });
  const submission = await Submission.findById(submissionId).populate('assignment', 'faculty maxMarks');
  if (!submission) throw new HttpError(404, 'Submission was not found.');
  if (!submission.assignment || submission.assignment.faculty.toString() !== request.user.id) {
    throw new HttpError(404, 'Submission was not found.');
  }
  if (marksAwarded > submission.assignment.maxMarks) {
    throw new HttpError(400, `Marks cannot exceed ${submission.assignment.maxMarks}.`);
  }

  const evaluation = await Evaluation.findOneAndUpdate(
    { submission: submission.id },
    { submission: submission.id, faculty: request.user.id, marksAwarded, feedback, evaluatedAt: new Date() },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  submission.status = 'evaluated';
  submission.evaluation = evaluation.id;
  await submission.save();
  response.status(200).json({ evaluation });
});
