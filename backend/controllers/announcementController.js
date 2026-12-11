import Announcement from '../models/Announcement.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { readText } from '../middleware/validation.js';

export const listAnnouncements = asyncHandler(async (_request, response) => {
  const announcements = await Announcement.find()
    .sort({ publishedAt: -1 })
    .populate('author', 'name');
  response.status(200).json({ announcements });
});

export const createAnnouncement = asyncHandler(async (request, response) => {
  const title = readText(request.body, 'title', { max: 120 });
  const description = readText(request.body, 'description', { max: 1500 });
  const announcement = await Announcement.create({ title, description, author: request.user.id });
  await announcement.populate('author', 'name');
  response.status(201).json({ announcement });
});
