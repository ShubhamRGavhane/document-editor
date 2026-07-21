import mongoose, { Schema, Document as MongooseDoc, Model } from "mongoose";

export interface IDocument extends MongooseDoc {
  title: string;
  content: Buffer; // Merged Yjs binary document state
  ownerId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocument>(
  {
    title: { type: String, default: "Untitled Document", required: true, trim: true },
    content: { type: Buffer, default: Buffer.from([]) },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const DocumentModel: Model<IDocument> =
  mongoose.models.Document || mongoose.model<IDocument>("Document", DocumentSchema);
