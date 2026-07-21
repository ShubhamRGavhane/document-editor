import mongoose, { Schema, Document as MongooseDoc, Model } from "mongoose";

export interface IDocumentVersion extends MongooseDoc {
  documentId: mongoose.Types.ObjectId;
  snapshot: Buffer; // Yjs binary snapshot at this point in history
  label: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const DocumentVersionSchema = new Schema<IDocumentVersion>(
  {
    documentId: { type: Schema.Types.ObjectId, ref: "Document", required: true, index: true },
    snapshot: { type: Buffer, required: true },
    label: { type: String, required: true, trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const DocumentVersion: Model<IDocumentVersion> =
  mongoose.models.DocumentVersion ||
  mongoose.model<IDocumentVersion>("DocumentVersion", DocumentVersionSchema);
