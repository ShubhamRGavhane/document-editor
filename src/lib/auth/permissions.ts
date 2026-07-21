import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { DocumentPermission, DocumentRole } from "@/lib/db/models/DocumentPermission";

export async function getUserDocumentRole(
  documentId: string,
  userId: string
): Promise<DocumentRole | null> {
  await connectToDatabase();

  // 1. Check if user is the direct owner of the document
  const doc = await DocumentModel.findById(documentId).select("ownerId");
  if (!doc) return null;

  if (doc.ownerId.toString() === userId) {
    return "OWNER";
  }

  // 2. Check explicit granular permission record
  const permission = await DocumentPermission.findOne({
    documentId,
    userId,
  });

  if (permission) {
    return permission.role;
  }

  return null;
}
