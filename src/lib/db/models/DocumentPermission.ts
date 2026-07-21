import mongoose, { Schema, Document as MongooseDoc, Model } from "mongoose";

export type DocumentRole = "OWNER" | "EDITOR" | "VIEWER";

export interface IDocumentPermission extends MongooseDoc {
  documentId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: DocumentRole;
  createdAt: Date;
}

const DocumentPermissionSchema = new Schema<IDocumentPermission>(
  {
    documentId: { type: Schema.Types.ObjectId, ref: "Document", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    role: { type: String, enum: ["OWNER", "EDITOR", "VIEWER"], default: "VIEWER", required: true },
  },
  { timestamps: true }
);

// Ensure unique permission record per document and user
DocumentPermissionSchema.index({ documentId: 1, userId: 1 }, { unique: true });

export const DocumentPermission: Model<IDocumentPermission> =
  mongoose.models.DocumentPermission ||
  mongoose.model<IDocumentPermission>("DocumentPermission", DocumentPermissionSchema);
