import mongoose from 'mongoose';

const { Schema } = mongoose;

const submissionSchema = new Schema({
  assignment: { type: Schema.Types.ObjectId, ref: 'Assignment', required: true },
  student: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  storageName: { type: String, required: true, select: false },
  fileName: { type: String, required: true, trim: true, maxlength: 255 },
  contentType: { type: String, required: true },
  fileSize: { type: Number, required: true, min: 1, max: 5 * 1024 * 1024 },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
  submittedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['submitted', 'evaluated'], default: 'submitted' },
  evaluation: { type: Schema.Types.ObjectId, ref: 'Evaluation', default: null },
}, {
  timestamps: true,
  toJSON: {
    transform(_document, result) {
      delete result.storageName;
      delete result.__v;
      return result;
    },
  },
});

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });
submissionSchema.index({ student: 1, submittedAt: -1 });

const Submission = mongoose.models.Submission || mongoose.model('Submission', submissionSchema);
export default Submission;
