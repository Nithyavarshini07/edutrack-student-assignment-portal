import mongoose from 'mongoose';

const { Schema } = mongoose;

const assignmentSchema = new Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, required: true, trim: true, maxlength: 3000 },
  instructions: { type: String, trim: true, maxlength: 5000, default: '' },
  deadline: { type: Date, required: true },
  maxMarks: { type: Number, required: true, min: 1, max: 10000 },
  targetDepartment: { type: String, trim: true, default: 'All departments' },
  targetYear: { type: String, trim: true, default: 'All years' },
  status: { type: String, enum: ['draft', 'published'], default: 'published' },
  faculty: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  attachment: {
    fileName: { type: String, trim: true, maxlength: 255 },
    storageName: { type: String, trim: true },
    contentType: { type: String, trim: true },
    size: { type: Number, min: 0 },
  },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      if (result.attachment) delete result.attachment.storageName;
      delete result.__v;
      return result;
    },
  },
});

assignmentSchema.index({ status: 1, deadline: 1 });
assignmentSchema.index({ faculty: 1, createdAt: -1 });

const Assignment = mongoose.models.Assignment || mongoose.model('Assignment', assignmentSchema);
export default Assignment;
