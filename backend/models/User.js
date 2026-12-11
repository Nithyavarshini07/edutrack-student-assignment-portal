import mongoose from 'mongoose';
import { hashPassword as makePasswordHash, verifyPassword } from '../security/passwords.js';

const { Schema } = mongoose;
const roles = ['Student', 'Faculty'];
const departments = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Business'];
const years = ['1st Year', '2nd Year', '3rd Year', '4th Year'];

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: roles },
  identifier: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
  department: { type: String, required: true, enum: departments },
  year: {
    type: String,
    enum: [...years, ''],
    required() { return this.role === 'Student'; },
    default: '',
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.passwordHash;
      delete result.__v;
      return result;
    },
  },
});

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ identifier: 1 }, { unique: true });

userSchema.pre('save', async function hashPasswordBeforeSave() {
  if (!this.isModified('passwordHash')) return;
  this.passwordHash = await makePasswordHash(this.passwordHash);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return verifyPassword(password, this.passwordHash);
};

const User = mongoose.models.User || mongoose.model('User', userSchema);

export { departments, roles, years };
export default User;
