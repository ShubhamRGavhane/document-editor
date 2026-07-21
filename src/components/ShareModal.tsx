"use client";

import React, { useState, useEffect } from "react";
import { Share2, X, UserPlus, Shield, Trash2, Check, UserCheck } from "lucide-react";

interface PermissionItem {
  _id: string;
  userId: { _id: string; name: string; email: string };
  role: "OWNER" | "EDITOR" | "VIEWER";
}

interface ShareModalProps {
  documentId: string;
  isOpen: boolean;
  onClose: () => void;
  userRole?: string | null;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  documentId,
  isOpen,
  onClose,
  userRole,
}) => {
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"EDITOR" | "VIEWER">("EDITOR");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchPermissions();
    }
  }, [isOpen, documentId]);

  const fetchPermissions = async () => {
    try {
      const res = await fetch(`/api/documents/${documentId}/permissions`);
      if (res.ok) {
        const data = await res.json();
        setPermissions(data.permissions || []);
      }
    } catch (err) {
      console.error("Failed to fetch permissions:", err);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await fetch(`/api/documents/${documentId}/permissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });

      const data = await res.json();

      if (res.ok) {
        setEmail("");
        setSuccessMsg(`Access granted to ${email}`);
        setTimeout(() => setSuccessMsg(null), 3000);
        fetchPermissions();
      } else {
        setError(data.error || "Failed to grant access");
      }
    } catch (err: any) {
      setError("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRevoke = async (userId: string) => {
    try {
      const res = await fetch(
        `/api/documents/${documentId}/permissions?userId=${userId}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        fetchPermissions();
      }
    } catch (err) {
      console.error("Failed to revoke permission:", err);
    }
  };

  if (!isOpen) return null;

  const isOwner = userRole === "OWNER";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="w-full max-w-lg bg-panel border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-slate-900/60">
          <div className="flex items-center space-x-2 text-slate-100 font-bold text-lg">
            <Share2 className="w-5 h-5 text-blue-400" />
            <span>Share Document & Permissions</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invite Collaborator Form */}
        {isOwner ? (
          <form onSubmit={handleInvite} className="p-5 border-b border-border bg-slate-900/30 flex flex-col space-y-3">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Add Collaborator
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="email"
                placeholder="User email (e.g. user@example.com)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-accent"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as "EDITOR" | "VIEWER")}
                className="bg-background border border-border rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-accent font-medium"
              >
                <option value="EDITOR">Editor</option>
                <option value="VIEWER">Viewer</option>
              </select>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium transition-all flex items-center space-x-1.5 disabled:opacity-50 shadow-md shadow-blue-900/30"
              >
                <UserPlus className="w-4 h-4" />
                <span>Invite</span>
              </button>
            </div>
            {error && <p className="text-xs text-red-400">{error}</p>}
            {successMsg && (
              <p className="text-xs text-emerald-400 flex items-center space-x-1">
                <Check className="w-3.5 h-3.5" />
                <span>{successMsg}</span>
              </p>
            )}
          </form>
        ) : (
          <div className="p-4 bg-amber-500/10 border-b border-amber-500/20 text-amber-300 text-xs flex items-center space-x-2">
            <Shield className="w-4 h-4" />
            <span>Only the document Owner can modify user roles and invite new collaborators.</span>
          </div>
        )}

        {/* Existing Permissions List */}
        <div className="p-5 flex-1 overflow-y-auto max-h-64 space-y-3">
          <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
            People with Access
          </h4>

          {permissions.length === 0 ? (
            <div className="text-sm text-slate-500 italic">No external collaborators added yet.</div>
          ) : (
            permissions.map((p) => (
              <div
                key={p._id}
                className="flex items-center justify-between p-3 rounded-xl bg-background/50 border border-border"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-full bg-slate-800 border border-border flex items-center justify-center text-slate-300 font-bold text-xs">
                    {p.userId?.name ? p.userId.name[0].toUpperCase() : <UserCheck className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-slate-200">{p.userId?.name || "Collaborator"}</div>
                    <div className="text-xs text-slate-400">{p.userId?.email}</div>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <span
                    className={`text-xs px-2.5 py-1 rounded-full font-mono font-medium border ${
                      p.role === "OWNER"
                        ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                        : p.role === "EDITOR"
                        ? "bg-blue-500/10 text-blue-400 border-blue-500/30"
                        : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {p.role}
                  </span>

                  {isOwner && p.role !== "OWNER" && (
                    <button
                      onClick={() => handleRevoke(p.userId._id)}
                      className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                      title="Revoke Access"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
