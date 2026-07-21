import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { connectToDatabase } from "@/lib/db/mongodb";
import { DocumentModel } from "@/lib/db/models/Document";
import { getUserDocumentRole } from "@/lib/auth/permissions";
import { checkRateLimit } from "@/lib/ratelimit";
import * as Y from "yjs";

const MAX_PAYLOAD_BYTES = 5 * 1024 * 1024; // 5MB limit to prevent OOM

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

    // 1. Rate Limiting Check (OOM & DDoS defense)
    const rateLimit = await checkRateLimit(`sync:${session.userId}`, 40, 10000);
    if (!rateLimit.success) {
      return NextResponse.json(
        { error: "Rate limit exceeded. Slow down sync requests." },
        { status: 429 }
      );
    }

    // 2. Role Authorization Check
    const role = await getUserDocumentRole(id, session.userId);
    if (!role) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { stateVector: clientStateVectorB64, updates: clientUpdatesB64 } = body;

    // Check if user is a VIEWER trying to push updates
    const isTryingToPush = Array.isArray(clientUpdatesB64) && clientUpdatesB64.length > 0;
    if (role === "VIEWER" && isTryingToPush) {
      return NextResponse.json(
        { error: "Forbidden: Viewers are not permitted to submit updates." },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const doc = await DocumentModel.findById(id);
    if (!doc) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 });
    }

    // 3. Reconstruct Server Y.Doc
    const serverYDoc = new Y.Doc();
    if (doc.content && doc.content.length > 0) {
      try {
        Y.applyUpdate(serverYDoc, new Uint8Array(doc.content), "server-load");
      } catch (err) {
        console.error("Error loading server document state:", err);
      }
    }

    let hasNewUpdates = false;

    // 4. Validate & Apply Incoming Client Updates safely
    if (isTryingToPush) {
      for (const updateB64 of clientUpdatesB64) {
        const updateBuffer = Buffer.from(updateB64, "base64");

        // Payload size sanity check
        if (updateBuffer.length > MAX_PAYLOAD_BYTES) {
          return NextResponse.json(
            { error: "Payload exceeds maximum allowed 5MB limit." },
            { status: 413 }
          );
        }

        try {
          Y.applyUpdate(serverYDoc, new Uint8Array(updateBuffer), "client-update");
          hasNewUpdates = true;
        } catch (updateErr) {
          console.error("Malformed Yjs update payload rejected:", updateErr);
          return NextResponse.json(
            { error: "Malformed update payload rejected." },
            { status: 400 }
          );
        }
      }
    }

    // 5. Save Merged State back to MongoDB if updated
    if (hasNewUpdates) {
      const mergedContentBuffer = Buffer.from(Y.encodeStateAsUpdate(serverYDoc));
      doc.content = mergedContentBuffer;
      doc.updatedAt = new Date();
      await doc.save();
    }

    // 6. Compute Missing Server Updates to send to client
    let missingUpdatesB64: string[] = [];
    if (clientStateVectorB64) {
      try {
        const clientStateVector = new Uint8Array(
          Buffer.from(clientStateVectorB64, "base64")
        );
        const missingServerUpdate = Y.encodeStateAsUpdate(
          serverYDoc,
          clientStateVector
        );
        if (missingServerUpdate.length > 0) {
          missingUpdatesB64.push(
            Buffer.from(missingServerUpdate).toString("base64")
          );
        }
      } catch (svErr) {
        console.warn("Invalid client state vector provided:", svErr);
      }
    }

    return NextResponse.json({
      success: true,
      missingUpdatesB64,
      serverSyncedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Sync API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
