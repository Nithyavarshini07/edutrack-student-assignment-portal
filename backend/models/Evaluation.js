import mongoose from 'mongoose';

const { Schema } = mongoose;

const evaluationSchema = new Schema({
  submission: { type: Schema.Types.ObjectId, ref: 'Submission', required: true, unique: true },
  faculty: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  marksAwarded: { type: Number, required: true, min: 0 },
  feedback: { type: String, trim: true, maxlength: 3000, default: '' },
  evaluatedAt: { type: Date, default: Date.now },
}, { timestamps: true });

evaluationSchema.index({ faculty: 1, evaluatedAt: -1 });

const Evaluation = mongoose.models.Evaluation || mongoose.model('Evaluation', evaluationSchema);
export default Evaluation;
