import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from './asyncHandler.js';

export const authenticate = asyncHandler(async (request, response, next) => {
  const [scheme, token] = (request.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    response.status(401).json({ error: 'A bearer token is required.' });
    return;
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    response.status(401).json({ error: 'The access token is invalid or expired.' });
    return;
  }

  if (typeof payload.sub !== 'string') {
    response.status(401).json({ error: 'The access token is invalid.' });
    return;
  }

  const user = await User.findById(payload.sub).select('_id role department year');
  if (!user) {
    response.status(401).json({ error: 'The account for this token no longer exists.' });
    return;
  }

  request.user = {
    id: user.id,
    role: user.role,
    department: user.department,
    year: user.year,
  };
  next();
});

export function authorize(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      response.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}
