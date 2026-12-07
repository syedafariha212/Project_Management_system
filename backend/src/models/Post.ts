import mongoose, { Schema, Types } from "mongoose";

export interface IPoll {
  question: string;
  options: string[];
  endsAt: Date;
}

export interface IPost {
  author: Types.ObjectId;
  title: string;
  content: string;
  tags: string[];
  visibility: "public" | "private";
  poll?: IPoll;
  createdAt: Date;
  updatedAt: Date;
}

const pollSchema = new Schema<IPoll>(
  {
    question: { type: String, required: true, trim: true, maxlength: 180 },
    options: {
      type: [{ type: String, trim: true, maxlength: 80 }],
      required: true,
      validate: {
        validator: (options: string[]) => options.length >= 2 && options.length <= 6,
        message: "Polls need between two and six options.",
      },
    },
    endsAt: { type: Date, required: true },
  },
  { _id: false },
);

const postSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, maxlength: 120, default: "" },
    content: { type: String, required: true, trim: true, maxlength: 2800 },
    tags: { type: [{ type: String, trim: true, lowercase: true, maxlength: 24 }], default: [] },
    visibility: { type: String, enum: ["public", "private"], default: "public", index: true },
    poll: { type: pollSchema, default: undefined },
  },
  { timestamps: true, strict: "throw" },
);

postSchema.index({ visibility: 1, createdAt: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1 });

export default mongoose.models.Post || mongoose.model<IPost>("Post", postSchema);
