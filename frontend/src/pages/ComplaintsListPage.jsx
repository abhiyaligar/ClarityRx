import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Search, ChevronRight, Clock, Shield, X } from "lucide-react";
import { complaintService } from "../services/complaintService";

const statusStyles = {
  PENDING_TRIAGE: "bg-amber-500/10 border-amber-500/30 text-amber-400",
  READY_TO_COMMIT: "bg-blue-500/10 border-blue-500/30 text-blue-400",
  COMMITTED: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
};

const severityStyles = {
  CRITICAL: "bg-red-500/20 text-red-400",
  MAJOR: "bg-amber-500/20 text-amber-400",
  MINOR: "bg-blue-500/20 text-blue-400",
};

const STATUS_OPTIONS = ["", "PENDING_TRIAGE", "READY_TO_COMMIT", "COMMITTED"];

export default function ComplaintsListPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const sentinelRef = useRef(null);
  const searchTimer = useRef(null);

  const fetch = useCallback(async (p, q, s) => {
    setLoading(true);
    setError(null);
    try {
      const params = { page: p, page_size: 10 };
      if (s) params.status = s;
      if (q) params.search = q;
      const data = await complaintService.list(params);
      if (p === 1) {
        setItems(data.items);
      } else {
        setItems((prev) => [...prev, ...data.items]);
      }
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load complaints.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setPage(1);
    fetch(1, search, statusFilter);
  }, [search, statusFilter, fetch]);

  const loadMore = useCallback(() => {
    if (loading || items.length >= total) return;
    const next = page + 1;
    setPage(next);
    fetch(next, search, statusFilter);
  }, [loading, items.length, total, page, search, statusFilter, fetch]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore]);

  const handleSearchChange = (e) => {
    setSearchInput(e.target.value);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setSearch(e.target.value.trim()), 400);
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearch("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 font-sans">
      <nav className="border-b border-white/10 bg-white/5 backdrop-blur-xl">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">AIVOA Copilot</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-sm text-slate-400 hover:text-white px-3 py-2 rounded-xl hover:bg-white/10 transition-all duration-200"
            >
              New Complaint
            </button>
            <span className="text-xs text-indigo-400 font-medium bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5">
              Pharma QMS
            </span>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-indigo-400" />
            <h1 className="text-xl font-bold text-white">Complaints</h1>
            {!loading && <span className="text-sm text-slate-400">({total})</span>}
          </div>
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder="Search by product, batch, customer..."
              className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all duration-200"
            />
            {searchInput && (
              <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="" className="bg-slate-800">All Status</option>
            {STATUS_OPTIONS.filter(Boolean).map((s) => (
              <option key={s} value={s} className="bg-slate-800">{s.replace(/_/g, " ")}</option>
            ))}
          </select>
        </div>

        {error && (
          <div className="border border-red-500/30 bg-red-500/10 rounded-xl px-4 py-3 text-sm text-red-400 mb-6">{error}</div>
        )}

        {!loading && items.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-xl">
            <FileText className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-400 mb-2">No complaints found</p>
            <button onClick={() => navigate("/dashboard")} className="text-sm text-indigo-400 hover:text-indigo-300 underline">
              Create your first complaint
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((c) => (
              <div
                key={c.id}
                onClick={() => navigate(`/dashboard?complaint=${c.id}`)}
                className="border border-white/10 rounded-xl p-4 bg-white/[0.03] hover:bg-white/[0.06] cursor-pointer transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-white">{c.complaint_number}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${statusStyles[c.status] || statusStyles.PENDING_TRIAGE}`}>
                      {c.status}
                    </span>
                    {c.severity && (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${severityStyles[c.severity] || ""}`}>
                        {c.severity}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div><span className="text-slate-500">Product: </span><span className="text-slate-300">{c.product_name}</span></div>
                  <div><span className="text-slate-500">Batch: </span><span className="text-slate-300">{c.batch_number}</span></div>
                  <div><span className="text-slate-500">Source: </span><span className="text-slate-300">{c.complaint_source || "\u2014"}</span></div>
                  <div className="text-right text-slate-500">{new Date(c.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            ))}
            <div ref={sentinelRef} className="h-4" />
            {loading && (
              <div className="flex items-center justify-center py-6">
                <Clock className="w-5 h-5 text-slate-500 animate-spin mr-2" />
                <span className="text-sm text-slate-400">Loading more...</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
