import jwt from 'jsonwebtoken';
import User, { departments, roles, years } from '../models/User.js';
import asyncHandler from '../middleware/asyncHandler.js';
import HttpError from '../middleware/HttpError.js';
import { readText } from '../middleware/validation.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createToken(user) {
  return jwt.sign(
    { role: user.role },
    process.env.JWT_SECRET,
    { subject: user.id, expiresIn: process.env.JWT_EXPIRES_IN || '1d', algorithm: 'HS256' },
  );
}

function accountResponse(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, identifier: user.identifier, department: user.department, year: user.year };
}

export const register = asyncHandler(async (request, response) => {
  const name = readText(request.body, 'name', { min: 2, max: 100 });
  const email = readText(request.body, 'email', { max: 254 }).toLowerCase();
  const password = readText(request.body, 'password', { min: 8, max: 72 });
  const role = readText(request.body, 'role', { max: 20 });
  const identifier = readText(request.body, 'identifier', { max: 40 }).toUpperCase();
  const department = readText(request.body, 'department', { max: 60 });
  const year = readText(request.body, 'year', { required: false, max: 20 });

  if (!emailPattern.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (Buffer.byteLength(password, 'utf8') > 72) throw new HttpError(400, 'Password must be 72 bytes or fewer.');
  if (!roles.includes(role)) throw new HttpError(400, 'Role must be Student or Faculty.');
  if (!departments.includes(department)) throw new HttpError(400, 'Choose a supported department.');
  if (role === 'Student' && !years.includes(year)) throw new HttpError(400, 'Choose a valid year of study.');
  if (role === 'Faculty' && year) throw new HttpError(400, 'Faculty accounts must not have a student year.');

  const user = await User.create({
    name,
    email,
    passwordHash: password,
    role,
    identifier,
    department,
    year: role === 'Student' ? year : '',
  });

  response.status(201).json({ user: accountResponse(user), token: createToken(user) });
});

export const login = asyncHandler(async (request, response) => {
  const email = readText(request.body, 'email', { max: 254 }).toLowerCase();
  const password = readText(request.body, 'password', { max: 72 });
  const requestedRole = readText(request.body, 'role', { required: false, max: 20 });
  if (!emailPattern.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (requestedRole && !roles.includes(requestedRole)) throw new HttpError(400, 'Role must be Student or Faculty.');

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || (requestedRole && user.role !== requestedRole) || !(await user.comparePassword(password))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }

  response.status(200).json({ user: accountResponse(user), token: createToken(user) });
});

export const currentUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);
  if (!user) throw new HttpError(404, 'User account was not found.');
  response.status(200).json({ user: accountResponse(user) });
});

export const updateCurrentUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);
  if (!user) throw new HttpError(404, 'User account was not found.');

  const name = readText(request.body, 'name', { min: 2, max: 100 });
  const email = readText(request.body, 'email', { max: 254 }).toLowerCase();
  const identifier = readText(request.body, 'identifier', { max: 40 }).toUpperCase();
  const department = readText(request.body, 'department', { max: 60 });
  const year = readText(request.body, 'year', { required: false, max: 20 });

  if (!emailPattern.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  if (!departments.includes(department)) throw new HttpError(400, 'Choose a supported department.');
  if (user.role === 'Student' && !years.includes(year)) throw new HttpError(400, 'Choose a valid year of study.');
  if (user.role === 'Faculty' && year) throw new HttpError(400, 'Faculty accounts must not have a student year.');

  Object.assign(user, { name, email, identifier, department, year: user.role === 'Student' ? year : '' });
  await user.save();
  response.status(200).json({ user: accountResponse(user) });
});
