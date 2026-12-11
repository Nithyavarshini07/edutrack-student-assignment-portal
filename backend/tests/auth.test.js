import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import test from 'node:test';
import User from '../models/User.js';
import { authenticate } from '../middleware/auth.js';

test('authentication attaches student department and year for assignment visibility', async () => {
  const originalFindById = User.findById;
  const originalSecret = process.env.JWT_SECRET;
  const secret = 'test-jwt-secret-for-auth-context';
  process.env.JWT_SECRET = secret;
  User.findById = (id) => {
    assert.equal(id, 'student-id');
    return {
      select: async (projection) => {
        assert.equal(projection, '_id role department year');
        return {
          id,
          role: 'Student',
          department: 'Computer Science',
          year: '4th Year',
        };
      },
    };
  };

  const request = {
    headers: {
      authorization: `Bearer ${jwt.sign({ role: 'Student' }, secret, { subject: 'student-id' })}`,
    },
  };

  try {
    await new Promise((resolve, reject) => {
      authenticate(request, {}, (error) => error ? reject(error) : resolve());
    });
    assert.deepEqual(request.user, {
      id: 'student-id',
      role: 'Student',
      department: 'Computer Science',
      year: '4th Year',
    });
  } finally {
    User.findById = originalFindById;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  }
});
