import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { User } from "@/lib/db/models/User";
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
    const permissions = await DocumentPermission.find({ documentId: id }).populate(
      "userId",
      "name email avatar"
    );

    return NextResponse.json({ permissions });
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
    if (role !== "OWNER") {
      return NextResponse.json(
        { error: "Forbidden: Only owners can manage permissions" },
        { status: 403 }
      );
    }

    const { email, role: targetRole } = await req.json();
    if (!email || !["EDITOR", "VIEWER"].includes(targetRole)) {
      return NextResponse.json(
        { error: "Valid user email and role (EDITOR/VIEWER) required" },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const userToInvite = await User.findOne({ email: email.toLowerCase() });
    if (!userToInvite) {
      return NextResponse.json(
        { error: "User with this email not found" },
        { status: 404 }
      );
    }

    const updatedPermission = await DocumentPermission.findOneAndUpdate(
      { documentId: id, userId: userToInvite._id },
      { role: targetRole },
      { upsert: true, new: true }
    ).populate("userId", "name email");

    return NextResponse.json({ permission: updatedPermission });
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
      return NextResponse.json(
        { error: "Forbidden: Only owners can revoke access" },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const userIdToRemove = searchParams.get("userId");
    if (!userIdToRemove) {
      return NextResponse.json({ error: "userId parameter required" }, { status: 400 });
    }

    await connectToDatabase();
    await DocumentPermission.findOneAndDelete({
      documentId: id,
      userId: userIdToRemove,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
