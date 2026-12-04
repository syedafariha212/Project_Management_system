import mongoose, { Schema } from "mongoose";

const schema = new Schema({
  student: { type: Schema.Types.ObjectId, ref: "User", required: true },
  subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
  semester: { type: Number, required: true, min: 1, max: 12 },
  internalMarks: {
    ia1: { type: Number, min: 0, default: null },
    ia2: { type: Number, min: 0, default: null },
    assignment: { type: Number, min: 0, default: null },
    practical: { type: Number, min: 0, default: null },
  },
  semesterMarks: { type: Number, min: 0, default: null },
  grade: { type: String, trim: true, uppercase: true, default: null },
  status: { type: String, enum: ["ONGOING", "COMPLETED", "BACKLOG", "CLEARED"], default: "ONGOING" },
  published: { type: Boolean, default: false },
}, { timestamps: true });

schema.index({ student: 1, subject: 1, semester: 1 }, { unique: true });
export default mongoose.models.AcademicRecord || mongoose.model("AcademicRecord", schema);
