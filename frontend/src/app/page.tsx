"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Home, 
  Database, 
  MessageSquare, 
  ShieldCheck, 
  TrendingUp, 
  Cpu, 
  Layers, 
  Server,
  ArrowRight,
  CheckCircle,
  Clock
} from "lucide-react";

export default function DashboardPage() {
  const [selectedOrg, setSelectedOrg] = useState({ id: "", name: "" });

  useEffect(() => {
    const handleOrgChange = () => {
      const orgId = localStorage.getItem("selected_org_id") || "762ea1cb-27be-4395-9ff0-5b5c9dc4e9fa";
      const orgName = localStorage.getItem("selected_org_name") || "Enterprise Org";
      setSelectedOrg({ id: orgId, name: orgName });
    };

    window.addEventListener("orgChanged", handleOrgChange);
    handleOrgChange(); // Initial load

    return () => {
      window.removeEventListener("orgChanged", handleOrgChange);
    };
  }, []);

  const stats = [
    {
      name: "Indexed Documents",
      value: "3 Active",
      subtext: "2 PDF, 1 Plain Text",
      icon: Database,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10"
    },
    {
      name: "RAG Vector Space",
      value: "1,845 Chunks",
      subtext: "Dimension size: 768",
      icon: Layers,
      color: "text-blue-400",
      bg: "bg-blue-500/10"
    },
    {
      name: "Average Latency",
      value: "245 ms",
      subtext: "Streaming token chunks",
      icon: Clock,
      color: "text-amber-400",
      bg: "bg-amber-500/10"
    },
    {
      name: "System Security",
      value: "Enforced",
      subtext: "Tenant isolated RLS",
      icon: ShieldCheck,
      color: "text-purple-400",
      bg: "bg-purple-500/10"
    }
  ];

  const recentDocs = [
    { name: "Q4_Financial_Statement_Audit.pdf", size: "2.4 MB", status: "Ready", date: "2026-06-12 14:32" },
    { name: "Operations_Guidebook_v2.1.txt", size: "420 KB", status: "Ready", date: "2026-06-11 09:15" },
    { name: "Legal_Partnership_MOU_Draft.pdf", size: "1.1 MB", status: "Failed", date: "2026-06-10 18:04" }
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8 bg-neutral-950 min-h-screen">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-neutral-100 flex items-center gap-2">
            Operations Intelligence
          </h1>
          <p className="text-neutral-500 text-sm">
            Active workspace context: <span className="text-emerald-450 font-semibold">{selectedOrg.name}</span>. Enforcing strict organization boundary RAG search.
          </p>
        </div>
        
        {/* System Health Tag */}
        <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 px-4 py-2 rounded-xl text-xs text-neutral-400 self-start md:self-auto shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Gemini Embedding Engine (text-embedding-004): 100% Online</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div 
              key={i} 
              className="p-5 bg-neutral-900/20 border border-neutral-850 rounded-2xl flex flex-col gap-3 shadow-lg hover:border-neutral-800 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">{stat.name}</span>
                <div className={`w-8 h-8 rounded-lg ${stat.bg} flex items-center justify-center`}>
                  <Icon className={`w-4.5 h-4.5 ${stat.color}`} />
                </div>
              </div>
              <div>
                <p className="text-2xl font-bold text-neutral-100 tracking-tight">{stat.value}</p>
                <p className="text-[11px] text-neutral-500 mt-0.5">{stat.subtext}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Columns - Quick Access */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Quick Tasks Card */}
          <div className="bg-neutral-900/10 border border-neutral-850 rounded-2xl p-6 space-y-4 shadow-xl">
            <h2 className="text-sm font-semibold text-neutral-300">Quick Operations</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              <Link 
                href="/vault"
                className="group p-5 bg-neutral-900/35 border border-neutral-850 rounded-xl hover:border-neutral-750 hover:bg-neutral-900/70 transition-all flex flex-col justify-between h-36"
              >
                <div className="w-10 h-10 rounded-lg bg-emerald-500/5 border border-emerald-500/15 flex items-center justify-center text-emerald-400">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200 group-hover:text-emerald-400 flex items-center gap-1 transition-colors">
                    Access Vault
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Upload corporate PDF and TXT data to vector spaces.
                  </p>
                </div>
              </Link>

              <Link 
                href="/chat"
                className="group p-5 bg-neutral-900/35 border border-neutral-850 rounded-xl hover:border-neutral-750 hover:bg-neutral-900/70 transition-all flex flex-col justify-between h-36"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-500/5 border border-blue-500/15 flex items-center justify-center text-blue-400">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-neutral-200 group-hover:text-blue-400 flex items-center gap-1 transition-colors">
                    Launch AI Copilot
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </h3>
                  <p className="text-[11px] text-neutral-500 mt-1">
                    Ask questions and stream answers based on uploaded files.
                  </p>
                </div>
              </Link>

            </div>
          </div>

          {/* Recent Vault activity */}
          <div className="bg-neutral-900/10 border border-neutral-850 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-300">Recent Vault Documents</h2>
              <Link href="/vault" className="text-xs text-emerald-400 hover:underline flex items-center gap-1">
                View all vault files
              </Link>
            </div>
            
            <div className="divide-y divide-neutral-900">
              {recentDocs.map((doc, i) => (
                <div key={i} className="py-3.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-3">
                    <Database className="w-4 h-4 text-neutral-500" />
                    <div>
                      <p className="font-medium text-neutral-200">{doc.name}</p>
                      <p className="text-[10px] text-neutral-500 font-mono mt-0.5">{doc.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-neutral-400">{doc.size}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] border ${
                      doc.status === "Ready" 
                        ? "bg-emerald-500/10 border-emerald-500/10 text-emerald-400"
                        : "bg-rose-500/10 border-rose-500/10 text-rose-400"
                    }`}>
                      {doc.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Column - Architecture info / details */}
        <div className="space-y-6">
          <div className="bg-neutral-900/20 border border-neutral-850 rounded-2xl p-6 space-y-5 shadow-xl">
            <h2 className="text-sm font-semibold text-neutral-300 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-500" />
              RAG Engine Status
            </h2>
            
            <div className="space-y-4 text-xs text-neutral-400">
              <div className="space-y-1.5 border-l-2 border-emerald-500 pl-3">
                <p className="font-semibold text-neutral-200">1. Vector Generation</p>
                <p className="leading-relaxed">
                  Incoming files are automatically parsed and translated into 768-dimensional float arrays using the Google Gemini model.
                </p>
              </div>

              <div className="space-y-1.5 border-l-2 border-emerald-500 pl-3">
                <p className="font-semibold text-neutral-200">2. Cosine Distance Queries</p>
                <p className="leading-relaxed">
                  Stored procedures dynamically search organization chunks for high-relevance matches utilizing HNSW indexes.
                </p>
              </div>

              <div className="space-y-1.5 border-l-2 border-emerald-500 pl-3">
                <p className="font-semibold text-neutral-200">3. Isolated Streaming</p>
                <p className="leading-relaxed">
                  Generative results are streamed directly using native word-by-word flushing with zero caching latency.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-neutral-900 flex items-center justify-between text-[11px] text-neutral-500 font-medium">
              <span>EF Core & Npgsql</span>
              <span>•</span>
              <span>Gemini 2.5 Flash</span>
              <span>•</span>
              <span>Supabase PG</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-neutral-900/40 to-neutral-950 border border-neutral-850 rounded-2xl p-6 space-y-4 shadow-xl">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <Server className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-neutral-200">Local Dev Server</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Connect the frontend dynamically to port <code className="bg-neutral-900 px-1 py-0.5 rounded text-neutral-400 font-mono text-[10px]">5076</code> to stream intelligence straight from your C# server.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
