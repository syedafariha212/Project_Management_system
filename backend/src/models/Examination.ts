import mongoose, { Schema } from "mongoose";

const schema = new Schema({
  title: { type: String, required: true, trim: true },
  subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
  semester: { type: Number, required: true, min: 1, max: 12 },
  department: { type: String, required: true, uppercase: true, trim: true },
  type: { type: String, enum: ["INTERNAL", "SEMESTER"], required: true },
  date: { type: Date, required: true },
  startTime: { type: String, required: true },
  durationMinutes: { type: Number, required: true, min: 1 },
  venue: { type: String, default: "" },
  instructions: { type: String, default: "" },
}, { timestamps: true });

schema.index({ subject: 1, type: 1, date: 1 }, { unique: true });
export default mongoose.models.Examination || mongoose.model("Examination", schema);
