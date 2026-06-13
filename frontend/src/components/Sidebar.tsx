"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, 
  Database, 
  MessageSquare, 
  ChevronLeft, 
  ChevronRight, 
  Building2, 
  User,
  Settings,
  ChevronDown
} from "lucide-react";

export default function Sidebar() {
  const orgs = [
    { name: "Enterprise Org", id: "762ea1cb-27be-4395-9ff0-5b5c9dc4e9fa" },
    { name: "Development Tenant", id: "d290f1ee-6c54-4b01-90e6-d701748f0851" },
    { name: "Staging Labs", id: "3c7a0c8b-2a7e-4b68-b80c-7b24346e9dfd" }
  ];

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showOrgDropdown, setShowOrgDropdown] = useState(false);
  const [currentOrg, setCurrentOrg] = useState(orgs[0]);
  const pathname = usePathname();

  const navItems = [
    { name: "Dashboard", href: "/", icon: Home },
    { name: "Document Vault", href: "/vault", icon: Database },
    { name: "AI Copilot", href: "/chat", icon: MessageSquare },
  ];

  React.useEffect(() => {
    const savedOrgId = localStorage.getItem("selected_org_id");
    if (savedOrgId) {
      const found = orgs.find(o => o.id === savedOrgId);
      if (found) {
        setCurrentOrg(found);
        return;
      }
    }
    // Set defaults if not present
    localStorage.setItem("selected_org_id", orgs[0].id);
    localStorage.setItem("selected_org_name", orgs[0].name);
  }, []);

  const selectOrg = (org: typeof orgs[0]) => {
    setCurrentOrg(org);
    localStorage.setItem("selected_org_id", org.id);
    localStorage.setItem("selected_org_name", org.name);
    setShowOrgDropdown(false);
    window.dispatchEvent(new Event("orgChanged"));
  };

  return (
    <aside 
      className={`h-screen flex flex-col bg-neutral-950 border-r border-neutral-850 text-neutral-350 transition-all duration-300 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Top Header & Org Switcher */}
      <div className="p-4 border-b border-neutral-900 relative">
        <div className="flex items-center justify-between">
          {!isCollapsed ? (
            <div className="relative w-full">
              <button 
                onClick={() => setShowOrgDropdown(!showOrgDropdown)}
                className="flex items-center gap-2 w-full text-left bg-neutral-900/60 border border-neutral-800/80 px-3 py-2 rounded-lg hover:bg-neutral-900 transition text-sm font-medium focus:outline-none"
              >
                <Building2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="truncate">{currentOrg.name}</span>
                <ChevronDown className="w-3.5 h-3.5 ml-auto opacity-60" />
              </button>

              {showOrgDropdown && (
                <div className="absolute top-12 left-0 right-0 z-50 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl py-1 mt-1 text-sm">
                  {orgs.map((org) => (
                    <button
                      key={org.id}
                      onClick={() => selectOrg(org)}
                      className="w-full text-left px-3 py-2 hover:bg-neutral-800 transition-colors"
                    >
                      {org.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="w-12 h-10 flex items-center justify-center bg-neutral-900 border border-neutral-800/80 rounded-lg">
              <Building2 className="w-4 h-4 text-emerald-500" />
            </div>
          )}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive 
                  ? "bg-neutral-900/80 text-emerald-400 border border-neutral-800/65" 
                  : "text-neutral-450 hover:bg-neutral-900/30 hover:text-neutral-200"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-emerald-400" : "text-neutral-500"}`} />
              {!isCollapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Collapse Toggle & Footer Profile */}
      <div className="p-4 border-t border-neutral-900 flex flex-col gap-3">
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="flex items-center justify-center w-full py-1.5 hover:bg-neutral-900/40 rounded-lg border border-neutral-900/20 text-neutral-500 hover:text-neutral-300 transition"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-3 bg-neutral-900/30 border border-neutral-900/50 p-2.5 rounded-xl">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <User className="w-4 h-4 text-emerald-400" />
          </div>
          {!isCollapsed && (
            <div className="truncate min-w-0">
              <p className="text-xs font-semibold text-neutral-200 truncate">Alexander Vance</p>
              <p className="text-[10px] text-neutral-500 truncate">Operations Director</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
