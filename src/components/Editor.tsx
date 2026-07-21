"use client";

import React, { useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Collaboration from "@tiptap/extension-collaboration";
import Placeholder from "@tiptap/extension-placeholder";
import * as Y from "yjs";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Undo,
  Redo,
  Lock,
  FileText,
} from "lucide-react";

interface EditorProps {
  yDoc: Y.Doc;
  isReadOnly?: boolean;
}

export const Editor: React.FC<EditorProps> = ({ yDoc, isReadOnly = false }) => {
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const editor = useEditor({
    editable: !isReadOnly,
    extensions: [
      StarterKit.configure({
        history: false, // History handled by Yjs collaboration
      }),
      Collaboration.configure({
        document: yDoc,
        fragment: yDoc.getXmlFragment("default"),
      }),
      Placeholder.configure({
        placeholder: "Start typing your local-first collaborative document here...",
      }),
    ],
    onUpdate({ editor }) {
      const text = editor.getText();
      setCharCount(text.length);
      const words = text.trim().split(/\s+/).filter(Boolean);
      setWordCount(words.length);
    },
  });

  useEffect(() => {
    if (editor) {
      editor.setEditable(!isReadOnly);
    }
  }, [isReadOnly, editor]);

  if (!editor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <FileText className="w-8 h-8 animate-pulse text-blue-500 mb-2" />
        <p className="text-sm font-medium">Initializing local-first document state...</p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto my-6 bg-panel/60 border border-border rounded-xl shadow-xl overflow-hidden backdrop-blur-sm">
      {/* Read-Only Notice for Viewers */}
      {isReadOnly && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center space-x-2 text-amber-300 text-xs font-medium">
          <Lock className="w-3.5 h-3.5" />
          <span>Viewing Mode: You have read-only access to this document. Edit permissions are required to make changes.</span>
        </div>
      )}

      {/* Formatting Toolbar */}
      {!isReadOnly && (
        <div className="border-b border-border bg-slate-900/60 p-2 flex flex-wrap items-center gap-1">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("bold") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("italic") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("strike") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-border mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("heading", { level: 1 }) ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Heading 1"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("heading", { level: 2 }) ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Heading 2"
          >
            <Heading2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("heading", { level: 3 }) ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Heading 3"
          >
            <Heading3 className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-border mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("bulletList") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("orderedList") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>

          <div className="h-5 w-px bg-border mx-1" />

          <button
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("blockquote") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Blockquote"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-2 rounded hover:bg-slate-800 text-slate-300 transition-colors ${
              editor.isActive("codeBlock") ? "bg-blue-600/30 text-blue-400 border border-blue-500/30" : ""
            }`}
            title="Code Block"
          >
            <Code className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Editor Surface */}
      <EditorContent editor={editor} className="p-4 sm:p-6" />

      {/* Editor Footer / Word Count Bar */}
      <div className="border-t border-border bg-slate-950/60 px-4 py-2.5 flex items-center justify-between text-xs text-slate-400 font-mono">
        <div className="flex items-center space-x-4">
          <span>{wordCount} words</span>
          <span>{charCount} characters</span>
        </div>
        <div className="text-slate-500">
          State Engine: <span className="text-accent font-semibold">Yjs CRDT (IndexedDB)</span>
        </div>
      </div>
    </div>
  );
};
