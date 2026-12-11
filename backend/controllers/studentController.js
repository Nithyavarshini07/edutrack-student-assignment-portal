import User from '../models/User.js';
import asyncHandler from '../middleware/asyncHandler.js';

export const listStudents = asyncHandler(async (_request, response) => {
  const students = await User.find({ role: 'Student' })
    .select('name identifier department year')
    .sort({ name: 1 });
  response.status(200).json({ students });
});
