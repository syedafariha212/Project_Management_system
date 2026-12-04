import mongoose, { Schema, type InferSchemaType } from "mongoose";

const resultSchema = new Schema(
  {
    student: { type: Schema.Types.ObjectId, ref: "User", required: true },
    semester: { type: Number, required: true, min: 1, max: 12 },
    sgpa: { type: Number, min: 0, max: 10, default: null },
    cgpa: { type: Number, min: 0, max: 10, default: null },
    completedCredits: { type: Number, min: 0, default: 0 },
    pendingCredits: { type: Number, min: 0, default: 0 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

resultSchema.index({ student: 1, semester: 1 }, { unique: true });

export type IResult = InferSchemaType<typeof resultSchema>;

export default mongoose.models.Result || mongoose.model("Result", resultSchema);
