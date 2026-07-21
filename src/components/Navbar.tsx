"use client";

import React from "react";
import Link from "next/link";
import { SyncStatus } from "@/lib/sync/syncEngine";
import {
  FileText,
  Wifi,
  WifiOff,
  RefreshCw,
  Share2,
  History,
  Sparkles,
  LogOut,
  User as UserIcon,
  CheckCircle2,
} from "lucide-react";

interface NavbarProps {
  documentTitle?: string;
  onTitleChange?: (newTitle: string) => void;
  syncStatus?: SyncStatus;
  userRole?: string | null;
  onOpenShare?: () => void;
  onOpenVersions?: () => void;
  onOpenAi?: () => void;
  user?: { name: string; email: string } | null;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  documentTitle,
  onTitleChange,
  syncStatus,
  userRole,
  onOpenShare,
  onOpenVersions,
  onOpenAi,
  user,
  onLogout,
}) => {
  return (
    <header className="h-16 border-b border-border bg-panel/80 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-30">
      {/* Brand & Document Title */}
      <div className="flex items-center space-x-3">
        <Link
          href="/"
          className="flex items-center space-x-2 text-accent font-bold text-lg hover:opacity-90 transition-opacity"
        >
          <div className="w-9 h-9 rounded-lg bg-accent/20 border border-accent/40 flex items-center justify-center text-accent">
            <FileText className="w-5 h-5" />
          </div>
          <span className="hidden sm:inline bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            EdTech DocEngine
          </span>
        </Link>

        {documentTitle !== undefined && onTitleChange && (
          <div className="flex items-center space-x-2 ml-2 pl-3 border-l border-border">
            <input
              type="text"
              value={documentTitle}
              onChange={(e) => onTitleChange(e.target.value)}
              disabled={userRole === "VIEWER"}
              placeholder="Untitled Document"
              className="bg-transparent text-sm sm:text-base font-semibold focus:outline-none focus:bg-background/50 px-2 py-1 rounded border border-transparent focus:border-border transition-all text-slate-100 disabled:opacity-75"
            />
            {userRole && (
              <span
                className={`text-xs px-2 py-0.5 rounded font-mono font-medium border ${
                  userRole === "OWNER"
                    ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
                    : userRole === "EDITOR"
                    ? "bg-blue-500/10 text-blue-400 border-blue-500/30"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                }`}
              >
                {userRole}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Sync Status Badge & Action Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {syncStatus && (
          <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-background/60 border border-border text-xs">
            {!syncStatus.isOnline ? (
              <span className="flex items-center space-x-1.5 text-amber-400 font-medium">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Offline Mode</span>
              </span>
            ) : syncStatus.isSyncing ? (
              <span className="flex items-center space-x-1.5 text-blue-400 font-medium animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden md:inline">Syncing changes...</span>
              </span>
            ) : syncStatus.pendingUpdatesCount > 0 ? (
              <span className="flex items-center space-x-1.5 text-indigo-400 font-medium">
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {syncStatus.pendingUpdatesCount} queued
                </span>
              </span>
            ) : (
              <span className="flex items-center space-x-1.5 text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Synced to Cloud</span>
              </span>
            )}
          </div>
        )}

        {/* Feature Action Buttons */}
        {onOpenAi && (
          <button
            onClick={onOpenAi}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600/50 hover:to-indigo-600/50 border border-purple-500/40 text-purple-200 text-xs sm:text-sm font-medium transition-all shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>
        )}

        {onOpenVersions && (
          <button
            onClick={onOpenVersions}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-border text-slate-200 text-xs sm:text-sm font-medium transition-all"
            title="Version History"
          >
            <History className="w-4 h-4 text-slate-400" />
            <span className="hidden md:inline">History</span>
          </button>
        )}

        {onOpenShare && (
          <button
            onClick={onOpenShare}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-medium transition-all shadow-md shadow-blue-900/30"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">Share</span>
          </button>
        )}

        {/* User Profile / Logout */}
        {user && (
          <div className="flex items-center space-x-2 pl-2 border-l border-border">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-border flex items-center justify-center text-slate-300 font-bold text-xs">
              {user.name ? user.name[0].toUpperCase() : <UserIcon className="w-4 h-4" />}
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
