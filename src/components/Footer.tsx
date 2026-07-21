"use client";

import React from "react";
import { Github, Linkedin } from "lucide-react";

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-border bg-panel/60 backdrop-blur-md py-6 px-4 mt-auto">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        {/* Candidate Branding */}
        <div className="flex items-center space-x-1.5 font-medium">
          <span>Developed by</span>
          <span className="text-slate-200 font-semibold">Shubham R. Gavhane</span>
          <span>• House of Edtech Assignment v2.1</span>
        </div>

        {/* Candidate Social Links (Submission Requirement) */}
        <div className="flex items-center space-x-4">
          <a
            href="https://github.com/ShubhamRGavhane"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1.5 text-slate-300 hover:text-blue-400 transition-colors font-medium"
          >
            <Github className="w-4 h-4" />
            <span>GitHub Profile</span>
          </a>

          <a
            href="https://www.linkedin.com/in/shubham-r-gavhane/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-1.5 text-slate-300 hover:text-blue-400 transition-colors font-medium"
          >
            <Linkedin className="w-4 h-4 text-blue-400" />
            <span>LinkedIn Profile</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
