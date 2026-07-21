import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { DocumentPermission } from "@/lib/db/models/DocumentPermission";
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
    const doc = await DocumentModel.findById(id);

    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // Convert Buffer content to base64 string for initial client sync load
    const contentB64 = doc.content ? doc.content.toString("base64") : "";

    return NextResponse.json({
      document: {
        id: doc._id.toString(),
        title: doc.title,
        ownerId: doc.ownerId.toString(),
        contentB64,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
      },
      role,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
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
      return NextResponse.json({ error: "Forbidden: Viewers cannot rename documents" }, { status: 403 });
    }

    const { title } = await req.json();
    if (!title || !title.trim()) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    await connectToDatabase();
    const doc = await DocumentModel.findByIdAndUpdate(
      id,
      { title: title.trim(), updatedAt: new Date() },
      { new: true }
    );

    return NextResponse.json({ document: doc });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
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
    if (role !== "OWNER") {
      return NextResponse.json({ error: "Forbidden: Only owners can delete documents" }, { status: 403 });
    }

    await connectToDatabase();
    await DocumentModel.findByIdAndDelete(id);
    await DocumentPermission.deleteMany({ documentId: id });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
