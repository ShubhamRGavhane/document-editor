import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { DocumentVersion } from "@/lib/db/models/DocumentVersion";
import { getUserDocumentRole } from "@/lib/auth/permissions";
import * as Y from "yjs";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; versionId: string }> }
) {
  try {
    const { id, versionId } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserDocumentRole(id, session.userId);
    if (!role || role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewers cannot restore versions" },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const targetVersion = await DocumentVersion.findById(versionId);
    if (!targetVersion || targetVersion.documentId.toString() !== id) {
      return NextResponse.json({ error: "Version not found" }, { status: 404 });
    }

    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // 1. Reconstruct current document Y.Doc
    const currentYDoc = new Y.Doc();
    if (doc.content && doc.content.length > 0) {
      try {
        Y.applyUpdate(currentYDoc, new Uint8Array(doc.content));
      } catch (e) {}
    }

    // 2. Reconstruct target snapshot Y.Doc
    const snapshotYDoc = new Y.Doc();
    if (targetVersion.snapshot && targetVersion.snapshot.length > 0) {
      try {
        Y.applyUpdate(snapshotYDoc, new Uint8Array(targetVersion.snapshot));
      } catch (e) {}
    }

    // 3. Extract XML fragment from snapshot and apply to current document
    const snapshotXml = snapshotYDoc.getXmlFragment("default");
    const currentXml = currentYDoc.getXmlFragment("default");

    currentYDoc.transact(() => {
      currentXml.delete(0, currentXml.length);
      if (snapshotXml.length > 0) {
        currentXml.insert(0, snapshotXml.toArray() as any[]);
      }
    });

    // 5. Save updated state back to MongoDB
    doc.content = Buffer.from(Y.encodeStateAsUpdate(currentYDoc));
    doc.updatedAt = new Date();
    await doc.save();

    return NextResponse.json({
      success: true,
      message: `Successfully restored document state to version: ${targetVersion.label}`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
