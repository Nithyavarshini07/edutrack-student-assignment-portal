import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import Submission from '../models/Submission.js';
import Assignment from '../models/Assignment.js';
import asyncHandler from '../middleware/asyncHandler.js';
import HttpError from '../middleware/HttpError.js';
import { uploadDirectory } from '../config/storage.js';
import { createStorageName } from '../middleware/upload.js';
import { readObjectId, readText } from '../middleware/validation.js';

export const listSubmissions = asyncHandler(async (request, response) => {
  let filter;
  if (request.user.role === 'Student') {
    filter = { student: request.user.id };
  } else {
    const assignmentIds = await Assignment.find({ faculty: request.user.id }).distinct('_id');
    filter = { assignment: { $in: assignmentIds } };
  }

  if (request.query.assignmentId) {
    const assignmentId = readObjectId(request.query.assignmentId, 'Assignment ID');
    if (request.user.role === 'Faculty' && !(await Assignment.exists({ _id: assignmentId, faculty: request.user.id }))) {
      throw new HttpError(404, 'Assignment was not found.');
    }
    filter.assignment = assignmentId;
  }
  if (request.query.status) {
    const status = readText(request.query, 'status', { max: 20 });
    if (!['submitted', 'evaluated'].includes(status)) throw new HttpError(400, 'Status must be submitted or evaluated.');
    filter.status = status;
  }

  const submissions = await Submission.find(filter)
    .sort({ submittedAt: -1 })
    .populate('student', 'name email identifier department year')
    .populate('assignment', 'title subject deadline maxMarks faculty')
    .populate('evaluation');
  response.status(200).json({ submissions });
});

export const createSubmission = asyncHandler(async (request, response) => {
  const assignmentId = readObjectId(request.body.assignmentId, 'Assignment ID');
  const comment = readText(request.body, 'comment', { required: false, max: 1000 });
  if (!request.file) throw new HttpError(400, 'Choose a PDF, DOC, or DOCX file to submit.');

  const assignment = await Assignment.findOne({ _id: assignmentId, status: 'published' });
  if (!assignment) throw new HttpError(404, 'Published assignment was not found.');
  if (assignment.targetDepartment !== 'All departments' && assignment.targetDepartment !== request.user.department) {
    throw new HttpError(403, 'This assignment is not available to your department.');
  }
  if (assignment.targetYear !== 'All years' && assignment.targetYear !== request.user.year) {
    throw new HttpError(403, 'This assignment is not available to your year of study.');
  }
  if (assignment.deadline <= new Date()) throw new HttpError(400, 'The assignment deadline has passed.');

  const storageName = createStorageName(request.file.originalname);
  const filePath = path.join(uploadDirectory, storageName);
  try {
    await mkdir(uploadDirectory, { recursive: true });
    await writeFile(filePath, request.file.buffer, { flag: 'wx' });
    const submission = await Submission.create({
      assignment: assignment.id,
      student: request.user.id,
      storageName,
      fileName: request.file.originalname,
      contentType: request.file.mimetype,
      fileSize: request.file.size,
      comment,
    });
    response.status(201).json({ submission });
  } catch (error) {
    try {
      await unlink(filePath);
    } catch (cleanupError) {
      if (cleanupError.code !== 'ENOENT') console.error('Unable to remove a failed submission upload:', cleanupError.message);
    }
    throw error;
  }
});

export const downloadSubmissionFile = asyncHandler(async (request, response, next) => {
  const id = readObjectId(request.params.id, 'Submission ID');
  const submission = await Submission.findById(id).select('+storageName').populate('assignment', 'faculty');
  if (!submission) throw new HttpError(404, 'Submission was not found.');

  const isOwner = submission.student.toString() === request.user.id;
  const isAssignmentFaculty = submission.assignment?.faculty?.toString() === request.user.id;
  if (!isOwner && !isAssignmentFaculty) throw new HttpError(403, 'You cannot download this submission.');

  response.download(
    path.join(uploadDirectory, path.basename(submission.storageName)),
    submission.fileName,
    (error) => { if (error && !response.headersSent) next(error); },
  );
});
