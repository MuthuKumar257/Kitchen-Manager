import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Database, 
  CheckCircle2, 
  AlertCircle, 
  Copy, 
  Check, 
  RefreshCw, 
  ShieldCheck, 
  Layers, 
  ExternalLink,
  Sparkles,
  Server,
  Key,
  Globe
} from "lucide-react";
import { 
  getRuntimeSupabaseConfig, 
  setRuntimeSupabaseConfig, 
  getSupabase, 
  checkSupabaseConnection 
} from "../lib/supabase";
import { SUPABASE_SQL_SCHEMA } from "../lib/supabaseSchema";
import { MenuItem, RestaurantTable, PlacedOrder } from "../types";
import { saveMenuItemToSupabase, saveTableToSupabase, INITIAL_TABLES_SEED, clearMissingTableCache } from "../lib/supabaseDb";

interface SupabaseConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  menuItems?: MenuItem[];
  onToast?: (msg: string, type?: "success" | "error") => void;
}

export default function SupabaseConfigModal({
  isOpen,
  onClose,
  menuItems = [],
  onToast
}: SupabaseConfigModalProps) {
  const [url, setUrl] = useState("");
  const [key, setKey] = useState("");
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [copiedSchema, setCopiedSchema] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<"connection" | "schema" | "seed">("connection");

  useEffect(() => {
    if (isOpen) {
      const config = getRuntimeSupabaseConfig();
      setUrl(config.url || "");
      setKey(config.anonKey || "");
      // Auto-check connection on open
      runTest(config.url, config.anonKey);
    }
  }, [isOpen]);

  const runTest = async (testUrl?: string, testKey?: string) => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await checkSupabaseConnection();
      setTestResult(res);
    } catch (err: any) {
      setTestResult({ ok: false, message: err.message || "Connection check failed" });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSaveConfig = () => {
    const trimmedUrl = url.trim();
    const trimmedKey = key.trim();
    clearMissingTableCache();
    setRuntimeSupabaseConfig(trimmedUrl, trimmedKey);
    onToast?.("Supabase configuration saved! Reloading live sync channels...", "success");
    runTest(trimmedUrl, trimmedKey);
  };

  const handleCopySchema = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
      setCopiedSchema(true);
      setTimeout(() => setCopiedSchema(false), 3000);
      onToast?.("Supabase SQL Schema copied to clipboard!", "success");
    } catch (err) {
      onToast?.("Failed to copy automatically. Please select all manually.", "error");
    }
  };

  const handleSeedData = async () => {
    setIsSeeding(true);
    clearMissingTableCache();
    try {
      // 1. Seed tables
      for (const table of INITIAL_TABLES_SEED) {
        await saveTableToSupabase(table);
      }
      // 2. Seed menu items
      for (const item of menuItems) {
        await saveMenuItemToSupabase(item);
      }
      onToast?.("Tables & menu items synced successfully!", "success");
    } catch (err: any) {
      onToast?.(`Sync notice: ${err.message}`, "error");
    } finally {
      setIsSeeding(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="relative bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl text-white overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Supabase Cloud Database</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  PostgreSQL & Realtime
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage cloud database endpoints, SQL schemas, and live sync status
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-800 bg-slate-950/50 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("connection")}
            className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "connection"
                ? "border-emerald-500 text-emerald-400 font-bold"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Connection Settings
          </button>
          <button
            onClick={() => setActiveTab("schema")}
            className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "schema"
                ? "border-emerald-500 text-emerald-400 font-bold"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            SQL Schema (Postgres)
          </button>
          <button
            onClick={() => setActiveTab("seed")}
            className={`px-4 py-2.5 border-b-2 transition-all flex items-center gap-2 ${
              activeTab === "seed"
                ? "border-emerald-500 text-emerald-400 font-bold"
                : "border-transparent text-slate-400 hover:text-slate-200"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Seed / Data Sync
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {activeTab === "connection" && (
            <div className="space-y-5">
              {/* Status Banner */}
              <div className={`p-4 rounded-xl border flex items-start gap-3.5 ${
                testResult?.ok 
                  ? "bg-emerald-950/30 border-emerald-500/30 text-emerald-200"
                  : "bg-slate-800/50 border-slate-700 text-slate-300"
              }`}>
                {testResult?.ok ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-xs">
                  <div className="font-bold text-sm text-white mb-0.5">
                    {testResult?.ok ? "Supabase Cloud Database Connected" : "Local / Fallback Mode Active"}
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    {testResult?.message || "Using embedded REST API and local state until Supabase credentials are configured."}
                  </p>
                </div>
                <button
                  onClick={() => runTest()}
                  disabled={isTesting}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-bold text-white flex items-center gap-1.5 transition-colors shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isTesting ? "animate-spin text-emerald-400" : ""}`} />
                  {isTesting ? "Pinging..." : "Test Ping"}
                </button>
              </div>

              {/* Credentials Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-emerald-400" />
                    Supabase Project URL
                  </label>
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://your-project-ref.supabase.co"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Found in your Supabase Project Settings → API → Project URL
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Key className="h-3.5 w-3.5 text-emerald-400" />
                    Supabase Anon / Public Key
                  </label>
                  <input
                    type="password"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white font-mono placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Found in your Supabase Project Settings → API → Project API Keys (anon / public)
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <a
                    href="https://supabase.com/dashboard"
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1.5"
                  >
                    Open Supabase Dashboard
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <button
                    onClick={handleSaveConfig}
                    className="px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold rounded-xl shadow-lg transition-all"
                  >
                    Save & Apply Config
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === "schema" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">PostgreSQL Table & Realtime Definitions</h4>
                  <p className="text-xs text-slate-400">
                    Run this script in your Supabase SQL Editor to create all required tables.
                  </p>
                </div>
                <button
                  onClick={handleCopySchema}
                  className="px-3.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                >
                  {copiedSchema ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy SQL Script
                    </>
                  )}
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-[11px] text-emerald-400/90 max-h-72 overflow-y-auto leading-relaxed select-all">
                <pre>{SUPABASE_SQL_SCHEMA}</pre>
              </div>

              <div className="p-3 bg-slate-800/40 rounded-xl border border-slate-700/50 text-xs text-slate-300 flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>
                  This script creates tables for <strong className="text-white">menu_items</strong>, <strong className="text-white">orders</strong>, <strong className="text-white">restaurant_tables</strong>, <strong className="text-white">table_bookings</strong>, <strong className="text-white">settlements</strong>, and <strong className="text-white">shift_drawers</strong> with Realtime broadcasts.
                </span>
              </div>
            </div>
          )}

          {activeTab === "seed" && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-bold text-white">Sync Initial Seed Data to Supabase</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Populate your Supabase tables with initial restaurant tables and active menu items.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Restaurant Floor Tables</div>
                  <div className="text-lg font-extrabold text-white mt-1">20 Tables</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Main Hall, Garden Patio, VIP Cabins</div>
                </div>
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px] uppercase font-bold">Menu Dishes & Stock</div>
                  <div className="text-lg font-extrabold text-white mt-1">{menuItems.length} Dishes</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Biryani, Starters, Breads, Mains</div>
                </div>
              </div>

              <button
                onClick={handleSeedData}
                disabled={isSeeding}
                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Sparkles className={`h-4 w-4 ${isSeeding ? "animate-spin" : ""}`} />
                {isSeeding ? "Pushing Data to Supabase..." : "Push & Sync All Data to Supabase"}
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Supabase Cloud Integration Ready</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg transition-colors"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>
  );
}
