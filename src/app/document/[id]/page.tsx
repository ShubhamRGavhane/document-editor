"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Editor } from "@/components/Editor";
import { LocalFirstSyncEngine, SyncStatus } from "@/lib/sync/syncEngine";
import { VersionHistoryDrawer } from "@/components/VersionHistoryDrawer";
import { ShareModal } from "@/components/ShareModal";
import { AiAssistantDrawer } from "@/components/AiAssistantDrawer";
import { FileText, ArrowLeft } from "lucide-react";
import Link from "next/link";
import * as Y from "yjs";

export default function DocumentPage() {
  const params = useParams();
  const documentId = params.id as string;
  const router = useRouter();

  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [docTitle, setDocTitle] = useState("Untitled Document");
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | undefined>();

  // Modals & Drawers State
  const [isVersionsOpen, setIsVersionsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isAiOpen, setIsAiOpen] = useState(false);

  // Sync Engine Ref
  const syncEngineRef = useRef<LocalFirstSyncEngine | null>(null);

  useEffect(() => {
    initDocumentWorkspace();

    return () => {
      if (syncEngineRef.current) {
        syncEngineRef.current.destroy();
      }
    };
  }, [documentId]);

  const initDocumentWorkspace = async () => {
    try {
      // 1. Fetch Auth Session
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/auth");
        return;
      }
      const meData = await meRes.json();
      setUser(meData.user);

      // 2. Fetch Document Metadata & Role
      const docRes = await fetch(`/api/documents/${documentId}`);
      if (!docRes.ok) {
        if (docRes.status === 403) alert("You do not have permission to view this document.");
        router.push("/");
        return;
      }

      const docData = await docRes.json();
      setDocTitle(docData.document.title);
      setUserRole(docData.role);

      // 3. Instantiate Local-First Sync Engine (IndexedDB + Yjs)
      const engine = new LocalFirstSyncEngine(documentId);
      syncEngineRef.current = engine;

      // Subscribe to sync status updates
      engine.subscribeStatus((status) => {
        setSyncStatus(status);
      });

      // Load initial server binary state if provided and not yet cached in IndexedDB
      if (docData.document.contentB64) {
        try {
          const serverUpdateUint = Buffer.from(docData.document.contentB64, "base64");
          Y.applyUpdate(engine.yDoc, new Uint8Array(serverUpdateUint), "initial-server-load");
        } catch (e) {
          console.warn("Initial state apply warning:", e);
        }
      }

      engine.init();
    } catch (err) {
      console.error("Workspace init error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTitleChange = async (newTitle: string) => {
    setDocTitle(newTitle);
    try {
      await fetch(`/api/documents/${documentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle }),
      });
    } catch (e) {
      console.error("Rename document error:", e);
    }
  };

  const getDocumentText = () => {
    if (syncEngineRef.current) {
      return syncEngineRef.current.yDoc.getXmlFragment("default").toString();
    }
    return "";
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
  };

  if (isLoading || !syncEngineRef.current) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-slate-400">
        <FileText className="w-8 h-8 animate-pulse text-blue-500 mb-2" />
        <p className="text-sm font-medium">Loading document workspace & local cache...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar
        documentTitle={docTitle}
        onTitleChange={handleTitleChange}
        syncStatus={syncStatus}
        userRole={userRole}
        onOpenShare={() => setIsShareOpen(true)}
        onOpenVersions={() => setIsVersionsOpen(true)}
        onOpenAi={() => setIsAiOpen(true)}
        user={user}
        onLogout={handleLogout}
      />

      <main className="flex-1 p-4 sm:p-6 flex flex-col">
        {/* Back Link */}
        <div className="max-w-5xl w-full mx-auto mb-2">
          <Link
            href="/"
            className="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-blue-400 transition-colors font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Workspace</span>
          </Link>
        </div>

        {/* TipTap + Yjs Local-First Editor */}
        <Editor
          yDoc={syncEngineRef.current.yDoc}
          isReadOnly={userRole === "VIEWER"}
        />
      </main>

      {/* Drawers & Modals */}
      <VersionHistoryDrawer
        documentId={documentId}
        isOpen={isVersionsOpen}
        onClose={() => setIsVersionsOpen(false)}
        isReadOnly={userRole === "VIEWER"}
        onRestoreSuccess={() => {
          if (syncEngineRef.current) {
            syncEngineRef.current.triggerSync();
          }
        }}
      />

      <ShareModal
        documentId={documentId}
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        userRole={userRole}
      />

      <AiAssistantDrawer
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
        getDocumentText={getDocumentText}
      />

      <Footer />
    </div>
  );
}
