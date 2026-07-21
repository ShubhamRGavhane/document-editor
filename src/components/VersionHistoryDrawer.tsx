"use client";

import React, { useState, useEffect } from "react";
import { History, Plus, RotateCcw, X, Eye, Clock, User as UserIcon, Check } from "lucide-react";
import * as Y from "yjs";

interface VersionItem {
  id: string;
  label: string;
  createdBy: { name: string; email: string };
  createdAt: string;
  snapshotB64: string;
}

interface VersionHistoryDrawerProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
  isReadOnly?: boolean;
  onRestoreSuccess?: () => void;
}

export const VersionHistoryDrawer: React.FC<VersionHistoryDrawerProps> = ({
  documentId,
  isOpen,
  onClose,
  isReadOnly = false,
  onRestoreSuccess,
}) => {
  const [versions, setVersions] = useState<VersionItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<VersionItem | null>(null);
  const [previewText, setPreviewText] = useState<string>("");
  const [isRestoring, setIsRestoring] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchVersions();
    }
  }, [isOpen, documentId]);

  const fetchVersions = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`);
      if (res.ok) {
        const data = await res.json();
        setVersions(data.versions || []);
      }
    } catch (err) {
      console.error("Failed to fetch versions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;

    setIsCreating(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel.trim() }),
      });

      if (res.ok) {
        setNewLabel("");
        setMessage("Version snapshot captured successfully!");
        setTimeout(() => setMessage(null), 3000);
        fetchVersions();
      }
    } catch (err) {
      console.error("Failed to create snapshot:", err);
    } finally {
      setIsCreating(false);
    }
  };

  const handlePreview = (version: VersionItem) => {
    setSelectedVersion(version);
    if (version.snapshotB64) {
      try {
        const yDoc = new Y.Doc();
        const updateUint = Buffer.from(version.snapshotB64, "base64");
        Y.applyUpdate(yDoc, new Uint8Array(updateUint));
        setPreviewText(yDoc.getXmlFragment("default").toString() || "(Empty document)");
      } catch (err) {
        setPreviewText("Error decoding snapshot preview.");
      }
    } else {
      setPreviewText("(No content stored in snapshot)");
    }
  };

  const handleRestore = async (versionId: string) => {
    if (!confirm("Are you sure you want to restore this version? This will update the active document content while preserving full collaboration history.")) {
      return;
    }

    setIsRestoring(true);
    try {
      const res = await fetch(`/api/documents/${documentId}/versions/${versionId}/restore`, {
        method: "POST",
      });

      if (res.ok) {
        setMessage("Document restored successfully!");
        setTimeout(() => setMessage(null), 3000);
        if (onRestoreSuccess) onRestoreSuccess();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to restore version");
      }
    } catch (err) {
      console.error("Restore error:", err);
    } finally {
      setIsRestoring(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-panel border-l border-border h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center space-x-2 text-slate-100 font-bold text-lg">
            <History className="w-5 h-5 text-accent" />
            <span>Version History & Time Travel</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Capture Snapshot Form */}
        {!isReadOnly && (
          <form onSubmit={handleCreateSnapshot} className="p-4 border-b border-border bg-slate-900/40">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Save Snapshot
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Version label (e.g. Draft v1)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-accent"
              />
              <button
                type="submit"
                disabled={isCreating || !newLabel.trim()}
                className="px-3 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium transition-all flex items-center space-x-1 disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Save</span>
              </button>
            </div>
          </form>
        )}

        {message && (
          <div className="m-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs rounded-lg flex items-center space-x-2">
            <Check className="w-4 h-4" />
            <span>{message}</span>
          </div>
        )}

        {/* Versions Timeline List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400 text-sm">Loading version timeline...</div>
          ) : versions.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">
              No version snapshots captured yet. Create your first snapshot above!
            </div>
          ) : (
            versions.map((v) => (
              <div
                key={v.id}
                className="p-3.5 rounded-xl border border-border bg-background/50 hover:bg-background/80 transition-all flex flex-col space-y-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-semibold text-sm text-slate-100">{v.label}</h4>
                    <div className="flex items-center space-x-2 text-xs text-slate-400 mt-1">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      <span>{new Date(v.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handlePreview(v)}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center space-x-1"
                    title="Preview Snapshot"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs text-slate-400">
                  <div className="flex items-center space-x-1">
                    <UserIcon className="w-3.5 h-3.5 text-slate-500" />
                    <span>{v.createdBy?.name || "Author"}</span>
                  </div>
                  {!isReadOnly && (
                    <button
                      onClick={() => handleRestore(v.id)}
                      disabled={isRestoring}
                      className="text-accent hover:underline font-medium flex items-center space-x-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Snapshot Preview Modal */}
        {selectedVersion && (
          <div className="p-4 border-t border-border bg-slate-950/80 flex flex-col space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>Preview: {selectedVersion.label}</span>
              <button
                onClick={() => setSelectedVersion(null)}
                className="text-slate-500 hover:text-slate-300"
              >
                Close Preview
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto bg-background p-3 rounded border border-border text-xs text-slate-300 whitespace-pre-wrap font-mono">
              {previewText}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
