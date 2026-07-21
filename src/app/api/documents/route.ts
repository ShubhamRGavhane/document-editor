import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { DocumentPermission } from "@/lib/db/models/DocumentPermission";
import * as Y from "yjs";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    // Find documents owned by user OR shared with user
    const permissions = await DocumentPermission.find({ userId: session.userId });
    const sharedDocIds = permissions.map((p) => p.documentId);

    const documents = await DocumentModel.find({
      $or: [{ ownerId: session.userId }, { _id: { $in: sharedDocIds } }],
    })
      .sort({ updatedAt: -1 })
      .select("title ownerId createdAt updatedAt");

    return NextResponse.json({ documents });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { title } = await req.json().catch(() => ({ title: "Untitled Document" }));

    await connectToDatabase();

    // Create initial Yjs document state with default XmlFragment
    const yDoc = new Y.Doc();
    yDoc.getXmlFragment("default");

    const initialContentBuffer = Buffer.from(Y.encodeStateAsUpdate(yDoc));

    const newDoc = await DocumentModel.create({
      title: title || "Untitled Document",
      content: initialContentBuffer,
      ownerId: session.userId,
    });

    // Create OWNER permission record
    await DocumentPermission.create({
      documentId: newDoc._id,
      userId: session.userId,
      role: "OWNER",
    });

    return NextResponse.json({ document: newDoc }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
