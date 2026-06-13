"use client";

import React, { useState, useRef } from "react";
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Trash2, 
  Download,
  Search
} from "lucide-react";

interface Document {
  id: string;
  name: string;
  size: string;
  type: string;
  status: "Ready" | "Processing" | "Failed";
  uploadedAt: string;
}

export default function VaultPage() {
  const [dragActive, setDragActive] = useState(false);
  const [documents, setDocuments] = useState<Document[]>([
    {
      id: "doc-1",
      name: "Q4_Financial_Statement_Audit.pdf",
      size: "2.4 MB",
      type: "PDF Document",
      status: "Ready",
      uploadedAt: "2026-06-12 14:32"
    },
    {
      id: "doc-2",
      name: "Operations_Guidebook_v2.1.txt",
      size: "420 KB",
      type: "Plain Text",
      status: "Ready",
      uploadedAt: "2026-06-11 09:15"
    },
    {
      id: "doc-3",
      name: "Legal_Partnership_MOU_Draft.pdf",
      size: "1.1 MB",
      type: "PDF Document",
      status: "Failed",
      uploadedAt: "2026-06-10 18:04"
    }
  ]);
  const [searchQuery, setSearchQuery] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFiles(e.target.files);
    }
  };

  const handleFiles = (files: FileList) => {
    Array.from(files).forEach(file => {
      const newDoc: Document = {
        id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: file.name,
        size: formatBytes(file.size),
        type: file.type || "Unknown Document",
        status: "Processing",
        uploadedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
      };

      setDocuments(prev => [newDoc, ...prev]);

      // Simulate background RAG text extraction and embedding generation
      setTimeout(() => {
        setDocuments(prev => 
          prev.map(doc => 
            doc.id === newDoc.id 
              ? { ...doc, status: Math.random() > 0.15 ? "Ready" : "Failed" } 
              : doc
          )
        );
      }, 3000);
    });
  };

  const deleteDocument = (id: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== id));
  };

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  const filteredDocuments = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      {/* Page Title */}
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight text-neutral-100">Document Vault</h1>
        <p className="text-neutral-500 text-sm">
          Securely upload and manage corporate intelligence. Processed documents populate active RAG context.
        </p>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div 
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-300 ${
          dragActive 
            ? "border-emerald-500 bg-emerald-500/5 shadow-[0_0_20px_rgba(16,185,129,0.05)]" 
            : "border-neutral-800 bg-neutral-900/20 hover:border-neutral-700/80 hover:bg-neutral-900/30"
        }`}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileInput} 
          multiple 
          className="hidden" 
        />
        <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800/80 flex items-center justify-center text-neutral-400 group-hover:text-neutral-200 transition">
          <Upload className="w-5 h-5 text-emerald-500" />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-neutral-200">Drag & drop files here, or click to browse</p>
          <p className="text-xs text-neutral-500 mt-1">Supports PDF and TXT (Max 50MB)</p>
        </div>
      </div>

      {/* Vault List Control Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search vault documents..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-neutral-900 border border-neutral-800/80 rounded-xl pl-9 pr-4 py-2 text-sm text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-neutral-750 transition"
          />
        </div>
        <div className="text-xs text-neutral-500 font-medium">
          Showing {filteredDocuments.length} of {documents.length} files
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-neutral-950 border border-neutral-850 rounded-2xl overflow-hidden shadow-2xl">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-905 bg-neutral-900/40 text-neutral-400 text-xs font-semibold">
              <th className="p-4">Document Title</th>
              <th className="p-4">Uploaded At</th>
              <th className="p-4">File Size</th>
              <th className="p-4">RAG Status</th>
              <th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-905">
            {filteredDocuments.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-neutral-500">
                  No documents matching your search query.
                </td>
              </tr>
            ) : (
              filteredDocuments.map((doc) => (
                <tr key={doc.id} className="hover:bg-neutral-900/20 transition-colors">
                  <td className="p-4 flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800/85 flex items-center justify-center text-neutral-450 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="truncate min-w-0">
                      <p className="font-medium text-neutral-200 truncate">{doc.name}</p>
                      <p className="text-[10px] text-neutral-500 truncate">{doc.type}</p>
                    </div>
                  </td>
                  <td className="p-4 text-neutral-400 font-mono text-xs">{doc.uploadedAt}</td>
                  <td className="p-4 text-neutral-400 text-xs">{doc.size}</td>
                  <td className="p-4">
                    {doc.status === "Ready" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Ready
                      </span>
                    )}
                    {doc.status === "Processing" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/10">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Processing
                      </span>
                    )}
                    {doc.status === "Failed" && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/10">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-right space-x-1 shrink-0">
                    <button 
                      className="p-2 text-neutral-450 hover:text-neutral-200 hover:bg-neutral-900 rounded-lg transition"
                      title="Download raw document"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => deleteDocument(doc.id)}
                      className="p-2 text-neutral-500 hover:text-rose-450 hover:bg-neutral-900 rounded-lg transition"
                      title="Delete document"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
