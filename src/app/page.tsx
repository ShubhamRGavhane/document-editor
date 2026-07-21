"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import {
  FileText,
  Plus,
  Clock,
  Trash2,
  Lock,
  ArrowRight,
  Sparkles,
  WifiOff,
} from "lucide-react";

interface DocItem {
  _id: string;
  title: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export default function DashboardPage() {
  const [user, setUser] = useState<{ id: string; name: string; email: string } | null>(null);
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkUserAndFetchDocs();
  }, []);

  const checkUserAndFetchDocs = async () => {
    try {
      const meRes = await fetch("/api/auth/me");
      if (!meRes.ok) {
        router.push("/auth");
        return;
      }

      const meData = await meRes.json();
      setUser(meData.user);

      const docsRes = await fetch("/api/documents");
      if (docsRes.ok) {
        const docsData = await docsRes.json();
        setDocuments(docsData.documents || []);
      }
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateDoc = async () => {
    setIsCreating(true);
    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled Document" }),
      });

      if (res.ok) {
        const data = await res.json();
        router.push(`/document/${data.document._id}`);
      }
    } catch (err) {
      console.error("Create document error:", err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteDoc = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!confirm("Are you sure you want to delete this document?")) return;

    try {
      const res = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      if (res.ok) {
        setDocuments((prev) => prev.filter((d) => d._id !== id));
      } else {
        const err = await res.json();
        alert(err.error || "Failed to delete document");
      }
    } catch (err) {
      console.error("Delete document error:", err);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-slate-400">
        <FileText className="w-8 h-8 animate-pulse text-blue-500 mb-2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-8">
        {/* Header Hero Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-panel border border-border p-6 rounded-2xl shadow-xl">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
              Your Document Workspace
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Local-first documents with instant offline editing, Yjs CRDT synchronization, and time travel.
            </p>
          </div>

          <button
            onClick={handleCreateDoc}
            disabled={isCreating}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-blue-900/30 flex items-center space-x-2 disabled:opacity-50 self-start sm:self-auto"
          >
            <Plus className="w-5 h-5" />
            <span>{isCreating ? "Creating..." : "New Document"}</span>
          </button>
        </div>

        {/* Feature Highlights Pill Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-4 rounded-xl border border-border bg-slate-900/40 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <WifiOff className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-200">Zero Network UI Lag</h4>
              <p className="text-xs text-slate-400">IndexedDB local-first cache</p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-slate-900/40 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-200">Yjs CRDT Conflict Merging</h4>
              <p className="text-xs text-slate-400">Deterministic state reconciliation</p>
            </div>
          </div>

          <div className="p-4 rounded-xl border border-border bg-slate-900/40 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-200">AI Copilot & Time Travel</h4>
              <p className="text-xs text-slate-400">Version history & AI assistant</p>
            </div>
          </div>
        </div>

        {/* Documents Grid */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-200">All Documents</h2>

          {documents.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-panel/30">
              <FileText className="w-12 h-12 text-slate-500 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-300">No documents yet</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Create your first document to experience instant offline editing and real-time synchronization.
              </p>
              <button
                onClick={handleCreateDoc}
                className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Create Document</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents.map((doc) => (
                <Link
                  key={doc._id}
                  href={`/document/${doc._id}`}
                  className="group p-5 rounded-2xl border border-border bg-panel hover:bg-slate-800/80 transition-all flex flex-col justify-between shadow-lg hover:shadow-xl hover:border-blue-500/40 relative overflow-hidden"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
                        <FileText className="w-5 h-5" />
                      </div>

                      {doc.ownerId === user?.id && (
                        <button
                          onClick={(e) => handleDeleteDoc(doc._id, e)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h3 className="font-semibold text-slate-100 group-hover:text-blue-400 transition-colors text-base line-clamp-1">
                      {doc.title}
                    </h3>
                  </div>

                  <div className="pt-4 mt-4 border-t border-border/60 flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center space-x-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(doc.updatedAt).toLocaleDateString()}</span>
                    </div>
                    <span className="text-blue-400 font-medium group-hover:translate-x-1 transition-transform flex items-center space-x-1">
                      <span>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
