import mongoose from 'mongoose';
import path from 'node:path';
import Assignment from '../models/Assignment.js';
import Evaluation from '../models/Evaluation.js';
import Submission from '../models/Submission.js';
import asyncHandler from '../middleware/asyncHandler.js';
import HttpError from '../middleware/HttpError.js';
import { removeUploadedFile, saveUploadedFile, uploadDirectory } from '../config/storage.js';
import { readDate, readNumber, readObjectId, readText } from '../middleware/validation.js';

const departments = ['All departments', 'Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Business'];
const years = ['All years', '1st Year', '2nd Year', '3rd Year', '4th Year'];

function assignmentFields(body, creating) {
  const fields = {};
  const keys = ['title', 'subject', 'description', 'instructions', 'deadline', 'maxMarks', 'targetDepartment', 'targetYear', 'status'];
  const limits = { title: 120, subject: 100, description: 3000, instructions: 5000, targetDepartment: 60, targetYear: 20, status: 12 };

  for (const key of keys) {
    if (body?.[key] === undefined) {
      if (creating && ['targetDepartment', 'targetYear', 'status', 'instructions'].includes(key)) continue;
      if (!creating) continue;
    }
    if (key === 'deadline') fields.deadline = readDate(body, key);
    else if (key === 'maxMarks') fields.maxMarks = readNumber(body, key, { min: 1, max: 10000 });
    else if (key === 'instructions') fields.instructions = readText(body, key, { required: false, max: limits[key] });
    else fields[key] = readText(body, key, { max: limits[key], min: key === 'title' ? 3 : 1 });
  }

  if (fields.targetDepartment && !departments.includes(fields.targetDepartment)) throw new HttpError(400, 'Choose a supported target department.');
  if (fields.targetYear && !years.includes(fields.targetYear)) throw new HttpError(400, 'Choose a supported target year.');
  if (fields.status && !['draft', 'published'].includes(fields.status)) throw new HttpError(400, 'Status must be draft or published.');
  return fields;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function visibleAssignments(user) {
  if (user.role === 'Faculty') return { faculty: user.id };
  const visibility = [{ targetDepartment: 'All departments' }, { targetDepartment: { $exists: false } }];
  const yearVisibility = [{ targetYear: 'All years' }, { targetYear: { $exists: false } }];
  if (user.department) visibility.push({ targetDepartment: user.department });
  if (user.year) yearVisibility.push({ targetYear: user.year });
  return { status: 'published', $and: [{ $or: visibility }, { $or: yearVisibility }] };
}

export const listAssignments = asyncHandler(async (request, response) => {
  const filter = visibleAssignments(request.user);
  if (request.query.subject) filter.subject = readText(request.query, 'subject', { max: 100 });
  if (request.user.role === 'Faculty' && request.query.status) {
    const status = readText(request.query, 'status', { max: 12 });
    if (!['draft', 'published'].includes(status)) throw new HttpError(400, 'Status must be draft or published.');
    filter.status = status;
  }
  if (request.query.search) {
    const search = readText(request.query, 'search', { max: 100 });
    const expression = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: expression }, { subject: expression }, { description: expression }];
  }

  const sort = request.query.sort === 'latest' ? { deadline: -1 } : { deadline: 1 };
  const assignments = await Assignment.find(filter).sort(sort).populate('faculty', 'name department');
  response.status(200).json({ assignments });
});

export const getAssignment = asyncHandler(async (request, response) => {
  const id = readObjectId(request.params.id, 'Assignment ID');
  const assignment = await Assignment.findOne({ _id: id, ...visibleAssignments(request.user) }).populate('faculty', 'name department');
  if (!assignment) throw new HttpError(404, 'Assignment was not found.');
  response.status(200).json({ assignment });
});

export const createAssignment = asyncHandler(async (request, response) => {
  const fields = assignmentFields(request.body, true);
  if (fields.deadline <= new Date() && fields.status !== 'draft') throw new HttpError(400, 'Published assignment deadlines must be in the future.');

  let storedFile;
  try {
    if (request.file) storedFile = await saveUploadedFile(request.file);
    if (request.file) {
      fields.attachment = {
        fileName: request.file.originalname,
        storageName: storedFile.storageName,
        contentType: request.file.mimetype,
        size: request.file.size,
      };
    }

    const assignment = await Assignment.create({ ...fields, faculty: request.user.id });
    response.status(201).json({ assignment });
  } catch (error) {
    if (storedFile) {
      try {
        await removeUploadedFile(storedFile.storageName);
      } catch (cleanupError) {
        console.error('Unable to remove a failed assignment upload:', cleanupError.message);
      }
    }
    throw error;
  }
});

export const updateAssignment = asyncHandler(async (request, response) => {
  const id = readObjectId(request.params.id, 'Assignment ID');
  const fields = assignmentFields(request.body, false);
  const assignment = await Assignment.findOne({ _id: id, faculty: request.user.id });
  if (!assignment) throw new HttpError(404, 'Assignment was not found.');
  const previousAttachment = assignment.attachment?.storageName;
  const nextDeadline = fields.deadline || assignment.deadline;
  const nextStatus = fields.status || assignment.status;
  if (nextDeadline <= new Date() && nextStatus === 'published') {
    throw new HttpError(400, 'Published assignment deadlines must be in the future.');
  }

  let storedFile;
  try {
    if (request.file) {
      storedFile = await saveUploadedFile(request.file);
      fields.attachment = {
        fileName: request.file.originalname,
        storageName: storedFile.storageName,
        contentType: request.file.mimetype,
        size: request.file.size,
      };
    }
    Object.assign(assignment, fields);
    await assignment.save();
  } catch (error) {
    if (storedFile) await removeUploadedFile(storedFile.storageName);
    throw error;
  }

  if (storedFile && previousAttachment) await removeUploadedFile(previousAttachment);
  response.status(200).json({ assignment });
});

export const deleteAssignment = asyncHandler(async (request, response) => {
  const id = readObjectId(request.params.id, 'Assignment ID');
  const assignment = await Assignment.findOne({ _id: id, faculty: request.user.id });
  if (!assignment) throw new HttpError(404, 'Assignment was not found.');

  const session = await mongoose.startSession();
  let filesToRemove = [];
  try {
    await session.withTransaction(async () => {
      const submissions = await Submission.find({ assignment: id }).select('_id +storageName').session(session);
      filesToRemove = submissions.map((submission) => submission.storageName);
      const submissionIds = submissions.map((submission) => submission._id);
      await Evaluation.deleteMany({ submission: { $in: submissionIds } }, { session });
      await Submission.deleteMany({ assignment: id }, { session });
      await Assignment.deleteOne({ _id: id }, { session });
    });
  } finally {
    await session.endSession();
  }

  if (assignment.attachment?.storageName) filesToRemove.push(assignment.attachment.storageName);
  await Promise.all(filesToRemove.map((file) => removeUploadedFile(file)));
  response.status(200).json({ message: 'Assignment and related records were deleted.' });
});

export const downloadAssignmentAttachment = asyncHandler(async (request, response, next) => {
  const id = readObjectId(request.params.id, 'Assignment ID');
  const assignment = await Assignment.findOne({ _id: id, ...visibleAssignments(request.user) });
  if (!assignment || !assignment.attachment?.storageName) throw new HttpError(404, 'Assignment attachment was not found.');
  response.download(path.join(uploadDirectory, path.basename(assignment.attachment.storageName)), assignment.attachment.fileName, (error) => {
    if (error && !response.headersSent) next(error);
  });
});
