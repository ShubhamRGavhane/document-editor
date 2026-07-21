import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { DocumentVersion } from "@/lib/db/models/DocumentVersion";
import { getUserDocumentRole } from "@/lib/auth/permissions";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserDocumentRole(id, session.userId);
    if (!role) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await connectToDatabase();
    const versions = await DocumentVersion.find({ documentId: id })
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      versions: versions.map((v) => ({
        id: v._id.toString(),
        label: v.label,
        createdBy: v.createdBy,
        createdAt: v.createdAt,
        snapshotB64: v.snapshot ? v.snapshot.toString("base64") : "",
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserDocumentRole(id, session.userId);
    if (!role || role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewers cannot create version snapshots" },
        { status: 403 }
      );
    }

    const { label } = await req.json();
    if (!label || !label.trim()) {
      return NextResponse.json({ error: "Version label is required" }, { status: 400 });
    }

    await connectToDatabase();
    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    const newVersion = await DocumentVersion.create({
      documentId: id,
      snapshot: doc.content || Buffer.from([]),
      label: label.trim(),
      createdBy: session.userId,
    });

    return NextResponse.json({ version: newVersion }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
