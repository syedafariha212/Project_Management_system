import mongoose, { Schema, type InferSchemaType } from "mongoose";

const subjectSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 24 },
    department: { type: String, required: true, trim: true, uppercase: true, maxlength: 40 },
    semester: { type: Number, required: true, min: 1, max: 12 },
    credits: { type: Number, required: true, min: 0, max: 30 },
    faculty: { type: Schema.Types.ObjectId, ref: "User", default: null },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    syllabus: { type: String, trim: true, maxlength: 5000, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

subjectSchema.index({ code: 1, department: 1, semester: 1 }, { unique: true });

export type ISubject = InferSchemaType<typeof subjectSchema>;

export default mongoose.models.Subject || mongoose.model("Subject", subjectSchema);
