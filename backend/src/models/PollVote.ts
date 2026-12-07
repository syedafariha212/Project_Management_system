import mongoose, { Schema, Types } from "mongoose";

export interface IPollVote {
  post: Types.ObjectId;
  user: Types.ObjectId;
  optionIndex: number;
  createdAt: Date;
}

const pollVoteSchema = new Schema<IPollVote>(
  {
    post: { type: Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    optionIndex: { type: Number, required: true, min: 0, max: 5 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, strict: "throw" },
);

pollVoteSchema.index({ post: 1, user: 1 }, { unique: true });
pollVoteSchema.index({ post: 1, optionIndex: 1 });

export default mongoose.models.PollVote || mongoose.model<IPollVote>("PollVote", pollVoteSchema);
