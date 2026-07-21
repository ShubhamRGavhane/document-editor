"use client";

import React, { useState } from "react";
import { Sparkles, X, FileText, ArrowRight, Wand2, Check, Copy } from "lucide-react";

interface AiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  getDocumentText: () => string;
  onInsertResult?: (text: string) => void;
}

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  isOpen,
  onClose,
  getDocumentText,
  onInsertResult,
}) => {
  const [selectedAction, setSelectedAction] = useState<string>("summarize");
  const [customPrompt, setCustomPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    const docText = getDocumentText();
    if (!docText.trim()) {
      alert("Please type some document text first before invoking the AI assistant.");
      return;
    }

    setIsLoading(true);
    setAiResult(null);

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: selectedAction,
          prompt: customPrompt,
          documentText: docText,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setAiResult(data.result);
      } else {
        alert(data.error || "AI generation failed.");
      }
    } catch (err) {
      console.error("AI error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (aiResult) {
      navigator.clipboard.writeText(aiResult);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-md bg-panel border-l border-border h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between bg-gradient-to-r from-purple-900/40 to-indigo-900/40">
          <div className="flex items-center space-x-2 text-purple-200 font-bold text-lg">
            <Sparkles className="w-5 h-5 text-purple-400" />
            <span>AI Writing Copilot</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          {/* Action Selection Cards */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Select AI Capability
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setSelectedAction("summarize")}
                className={`p-3 rounded-xl border text-left transition-all text-xs font-semibold flex flex-col space-y-1 ${
                  selectedAction === "summarize"
                    ? "bg-purple-600/20 border-purple-500 text-purple-200 shadow-md"
                    : "bg-background/60 border-border text-slate-300 hover:bg-background"
                }`}
              >
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Executive Summary</span>
              </button>

              <button
                onClick={() => setSelectedAction("continue")}
                className={`p-3 rounded-xl border text-left transition-all text-xs font-semibold flex flex-col space-y-1 ${
                  selectedAction === "continue"
                    ? "bg-purple-600/20 border-purple-500 text-purple-200 shadow-md"
                    : "bg-background/60 border-border text-slate-300 hover:bg-background"
                }`}
              >
                <Wand2 className="w-4 h-4 text-indigo-400" />
                <span>Continue Writing</span>
              </button>

              <button
                onClick={() => setSelectedAction("fix_grammar")}
                className={`p-3 rounded-xl border text-left transition-all text-xs font-semibold flex flex-col space-y-1 ${
                  selectedAction === "fix_grammar"
                    ? "bg-purple-600/20 border-purple-500 text-purple-200 shadow-md"
                    : "bg-background/60 border-border text-slate-300 hover:bg-background"
                }`}
              >
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Fix Grammar & Flow</span>
              </button>

              <button
                onClick={() => setSelectedAction("tone_professional")}
                className={`p-3 rounded-xl border text-left transition-all text-xs font-semibold flex flex-col space-y-1 ${
                  selectedAction === "tone_professional"
                    ? "bg-purple-600/20 border-purple-500 text-purple-200 shadow-md"
                    : "bg-background/60 border-border text-slate-300 hover:bg-background"
                }`}
              >
                <Sparkles className="w-4 h-4 text-blue-400" />
                <span>Professional Tone</span>
              </button>
            </div>
          </div>

          {/* Optional Prompt Input */}
          {selectedAction === "continue" && (
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Specific Instructions (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Focus on offline synchronization benefits"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-purple-500"
              />
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="w-full py-3 px-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-purple-900/30 flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Wand2 className="w-4 h-4 animate-spin" />
                <span>Generating insights...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Run AI Assistant</span>
              </>
            )}
          </button>

          {/* Output Display */}
          {aiResult && (
            <div className="p-4 rounded-xl bg-background border border-purple-500/30 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                  AI Output
                </span>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={handleCopy}
                    className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors text-xs flex items-center space-x-1"
                    title="Copy to clipboard"
                  >
                    {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{isCopied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>

              <div className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-sans max-h-60 overflow-y-auto">
                {aiResult}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
