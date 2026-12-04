import mongoose, { Schema } from "mongoose";

const subjectSchema = new Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true },
  department: { type: String, required: true, trim: true, uppercase: true },
  semester: { type: Number, required: true, min: 1, max: 12 },
  credits: { type: Number, required: true, min: 0 },
  faculty: { type: Schema.Types.ObjectId, ref: "User", default: null },
  description: { type: String, default: "" },
  syllabus: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

subjectSchema.index({ code: 1, department: 1, semester: 1 }, { unique: true });
export default mongoose.models.Subject || mongoose.model("Subject", subjectSchema);
