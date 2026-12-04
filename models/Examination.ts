import mongoose, { Schema, type InferSchemaType } from "mongoose";

const examinationSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    subject: { type: Schema.Types.ObjectId, ref: "Subject", required: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    department: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    type: { type: String, enum: ["INTERNAL", "SEMESTER"], required: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true, trim: true, maxlength: 10 },
    durationMinutes: { type: Number, required: true, min: 1, max: 600 },
    venue: { type: String, trim: true, maxlength: 120, default: "" },
    instructions: { type: String, trim: true, maxlength: 3000, default: "" },
  },
  { timestamps: true }
);

examinationSchema.index({ subject: 1, type: 1, date: 1 }, { unique: true });

export type IExamination = InferSchemaType<typeof examinationSchema>;

export default mongoose.models.Examination ||
  mongoose.model("Examination", examinationSchema);
