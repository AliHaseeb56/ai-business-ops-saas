"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  AlertCircle
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedOrg, setSelectedOrg] = useState({ id: "", name: "" });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync selected organization context
  useEffect(() => {
    const handleOrgChange = () => {
      const orgId = localStorage.getItem("selected_org_id") || "762ea1cb-27be-4395-9ff0-5b5c9dc4e9fa";
      const orgName = localStorage.getItem("selected_org_name") || "Enterprise Org";
      setSelectedOrg({ id: orgId, name: orgName });
      
      // Reset chat history with a personalized greeting for the new organization context
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          content: `Hello, Alexander. I've initialized the AI Copilot context for **${orgName}**. 

I have indexed and prepared the semantic vector space for all documents in your **Document Vault**. You can query Q4 financials, operational checklists, or ask direct analytical questions. How can I help you optimize business operations today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        }
      ]);
    };

    // Listen to organization switcher events from Sidebar
    window.addEventListener("orgChanged", handleOrgChange);
    handleOrgChange(); // Initial load

    return () => {
      window.removeEventListener("orgChanged", handleOrgChange);
    };
  }, []);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Adjust input textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 180)}px`;
    }
  }, [input]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;

    const userQuery = input;
    setInput("");
    setIsLoading(true);

    const userMsgId = `user-${Date.now()}`;
    const newUserMessage: Message = {
      id: userMsgId,
      role: "user",
      content: userQuery,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    setMessages(prev => [...prev, newUserMessage]);

    const aiMsgId = `ai-${Date.now()}`;
    const newAiMessage: Message = {
      id: aiMsgId,
      role: "assistant",
      content: "", // Content will stream in
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };
    setMessages(prev => [...prev, newAiMessage]);

    try {
      const response = await fetch("/api/chat/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query: userQuery,
          orgId: selectedOrg.id
        })
      });

      if (!response.ok) {
        throw new Error(`Server returned status code: ${response.status}`);
      }

      if (!response.body) {
        throw new Error("No readable stream body returned from the proxy endpoint.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let accumulatedText = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: true });
          accumulatedText += chunk;
          
          setMessages(prev =>
            prev.map(msg =>
              msg.id === aiMsgId ? { ...msg, content: accumulatedText } : msg
            )
          );
        }
      }
    } catch (error: any) {
      console.error("Chat streaming failed:", error);
      setMessages(prev =>
        prev.map(msg =>
          msg.id === aiMsgId
            ? { 
                ...msg, 
                content: `### Ingestion Pipeline Alert\n\nFailed to establish streaming context. Ensure the ASP.NET Core backend is running locally at \`http://localhost:5076\` or check network configuration.\n\n*Error details: ${error.message}*`
              }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
      // Refocus textarea after completion
      textareaRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectSuggestion = (text: string) => {
    setInput(text);
    // Focus textarea
    textareaRef.current?.focus();
  };

  const suggestions = [
    {
      title: "Analyze Q4 Audits",
      desc: "Retrieve financial metrics, liabilities and revenue growth status.",
      query: "Review Q4 Financial Statement Audit"
    },
    {
      title: "Ingestion Pipeline",
      desc: "Check text chunking specifications and vector similarity threshold.",
      query: "What is the sliding window and chunk overlap size in Operations Guidebook?"
    },
    {
      title: "Tenant Isolation",
      desc: "Understand security boundaries and metadata context routing.",
      query: "Detail the multi-tenant security architecture and GUID boundaries."
    }
  ];

  return (
    <div className="flex flex-col h-screen bg-neutral-950 font-sans">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-neutral-900 bg-neutral-950/60 backdrop-blur-md sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-neutral-100 flex items-center gap-1.5">
              AI Copilot
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-normal border border-emerald-500/10">
                Active Context
              </span>
            </h1>
            <p className="text-[10px] text-neutral-500 truncate max-w-[200px] sm:max-w-xs">
              Org: {selectedOrg.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-neutral-450">
          <span className="flex items-center gap-1.5 text-xs text-neutral-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            Isolated Tenant Space
          </span>
        </div>
      </header>

      {/* Messages Scroll Container */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-6 md:px-8">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.map((msg) => {
            const isAI = msg.role === "assistant";
            return (
              <div 
                key={msg.id}
                className={`flex gap-4 p-4 rounded-2xl border transition-all duration-300 ${
                  isAI 
                    ? "bg-transparent border-transparent" 
                    : "bg-neutral-900/30 border-neutral-850/60 shadow-[0_4px_20px_rgba(0,0,0,0.2)] ml-auto max-w-[85%]"
                }`}
              >
                {/* Avatar Icon */}
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  isAI 
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                    : "bg-neutral-800 border-neutral-700 text-neutral-200"
                }`}>
                  {isAI ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                </div>

                {/* Message Content */}
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-semibold text-neutral-300">
                      {isAI ? "Assistant" : "Alexander"}
                    </span>
                    <span className="text-[9px] text-neutral-500 font-mono">
                      {msg.timestamp}
                    </span>
                  </div>
                  
                  <div className="text-sm text-neutral-300 leading-relaxed space-y-2 whitespace-pre-wrap select-text">
                    {/* Render basic markdown blocks for cleaner text (e.g. bold, bullet lists) */}
                    {msg.content ? (
                      msg.content.split("\n").map((line, i) => {
                        // Bold parsing (**text**)
                        let parsedLine = line;
                        const boldRegex = /\*\*(.*?)\*\*/g;
                        
                        // Bullet point parsing
                        if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
                          const content = line.trim().replace(/^[-*]\s+/, "");
                          return (
                            <ul key={i} className="list-disc list-inside ml-2 text-neutral-300 my-1">
                              <li>
                                <span dangerouslySetInnerHTML={{ 
                                  __html: content.replace(boldRegex, "<strong>$1</strong>").replace(/`(.*?)`/g, "<code class='bg-neutral-900 border border-neutral-800 px-1 py-0.5 rounded text-neutral-400 text-xs font-mono'>$1</code>") 
                                }} />
                              </li>
                            </ul>
                          );
                        }

                        // Headers parsing
                        if (line.startsWith("### ")) {
                          return <h3 key={i} className="text-md font-bold text-neutral-100 mt-3 mb-1">{line.replace("### ", "")}</h3>;
                        }
                        if (line.startsWith("## ")) {
                          return <h2 key={i} className="text-lg font-bold text-neutral-100 mt-4 mb-2">{line.replace("## ", "")}</h2>;
                        }

                        return (
                          <p 
                            key={i} 
                            dangerouslySetInnerHTML={{ 
                              __html: parsedLine
                                .replace(boldRegex, "<strong>$1</strong>")
                                .replace(/`(.*?)`/g, "<code class='bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400 text-xs font-mono'>$1</code>") 
                            }} 
                          />
                        );
                      })
                    ) : (
                      <span className="flex items-center gap-1.5 text-neutral-500 font-normal">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-500" />
                        Generating secure analysis stream...
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggestion Chips & Chat Input Box */}
      <div className="p-4 sm:p-6 border-t border-neutral-900 bg-neutral-950/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto space-y-4">
          
          {/* Show Suggestion Chips if Conversation is Brand New */}
          {messages.length === 1 && !isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {suggestions.map((sug, i) => (
                <button
                  key={i}
                  onClick={() => selectSuggestion(sug.query)}
                  className="p-3.5 text-left rounded-xl border border-neutral-850 bg-neutral-900/30 hover:border-neutral-700/80 hover:bg-neutral-900/80 transition-all duration-300 group cursor-pointer"
                >
                  <p className="text-xs font-semibold text-neutral-200 group-hover:text-emerald-400 flex items-center justify-between transition-colors">
                    {sug.title}
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                  </p>
                  <p className="text-[10px] text-neutral-500 mt-1 line-clamp-2 leading-relaxed">
                    {sug.desc}
                  </p>
                </button>
              ))}
            </div>
          )}

          {/* Chat Form */}
          <form onSubmit={handleSend} className="relative">
            <div className="overflow-hidden rounded-2xl border border-neutral-850 bg-neutral-900/20 backdrop-blur-md focus-within:border-neutral-750 transition-all shadow-xl">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask AI Copilot about corporate intelligence files..."
                rows={1}
                className="w-full bg-transparent border-0 py-3.5 pl-4 pr-14 text-sm text-neutral-200 placeholder-neutral-500 resize-none focus:outline-none focus:ring-0 min-h-[48px] max-h-[180px] leading-relaxed"
              />
              <div className="absolute right-3 bottom-3 flex items-center gap-2">
                <button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className={`p-2 rounded-xl border transition-all duration-200 ${
                    input.trim() && !isLoading
                      ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 hover:scale-105"
                      : "bg-neutral-900 border-neutral-800 text-neutral-600 cursor-not-allowed"
                  }`}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {/* Context Notice */}
            <div className="flex items-center justify-center gap-1.5 mt-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <p className="text-[10px] text-neutral-500 text-center font-medium">
                RAG Scoped completion context. Securely synced to active organization tenant files.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
