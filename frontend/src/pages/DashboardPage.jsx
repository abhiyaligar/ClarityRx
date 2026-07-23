import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CheckCircle } from "lucide-react";
import Navbar from "../components/Navbar";
import ComplaintForm from "../components/ComplaintForm";
import CopilotDrawer from "../components/CopilotDrawer";
import ESignModal from "../components/ESignModal";
import { resetForm, setCurrentComplaint, updateComplaint } from "../store/slices/complaintSlice";
import { resetCopilot } from "../store/slices/copilotSlice";
import { complaintService } from "../services/complaintService";

export default function DashboardPage() {
  const dispatch = useDispatch();
  const location = useLocation();
  const { currentId, status } = useSelector((s) => s.complaint);
  const [showEsmSign, setShowEsmSign] = useState(false);
  const [committed, setCommitted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("new") === "1") {
      dispatch(resetForm());
      dispatch(resetCopilot());
      return;
    }
    const cid = params.get("complaint");
    if (cid) {
      complaintService.getById(cid).then((c) => {
        dispatch(setCurrentComplaint(c));
      }).catch(() => {});
    }
  }, [location.search, location.key, dispatch]);

  const handleCommit = () => setShowEsmSign(true);

  const handleESignConfirm = async ({ email, password, reason }) => {
    if (!currentId) return;
    try {
      await dispatch(updateComplaint({ id: currentId, data: { status: "COMMITTED" } })).unwrap();
      setShowEsmSign(false);
      setCommitted(true);
      setTimeout(() => setCommitted(false), 5000);
    } catch {
      setShowEsmSign(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 font-sans overflow-hidden">
      <Navbar />

      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-3 mb-6">
              <div>
                <h1 className="text-xl font-bold text-white">Log Customer Complaint</h1>
                <p className="text-xs text-slate-400">API & FDF Quality Assurance Module</p>
              </div>
              {currentId && status && (
                <span className={`ml-auto text-[11px] font-medium rounded-full px-3 py-1 shrink-0 border ${
                  status === "COMMITTED"
                    ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/30"
                    : status === "READY_TO_COMMIT"
                      ? "text-blue-400 bg-blue-500/10 border-blue-500/30"
                      : "text-amber-400 bg-amber-500/10 border-amber-500/30"
                }`}>
                  {status.replace(/_/g, " ")}
                </span>
              )}
            </div>

            {committed && (
              <div className="border border-emerald-500/30 bg-emerald-500/10 rounded-xl px-4 py-3 text-sm text-emerald-400 flex items-center gap-2 mb-4">
                <CheckCircle className="w-4 h-4" />
                Complaint committed to QMS Ledger successfully.
              </div>
            )}

            <ComplaintForm onCommit={handleCommit} />
          </div>
        </div>

        <div className="w-[400px] shrink-0 hidden lg:block">
          <CopilotDrawer />
        </div>
      </div>

      <ESignModal
        open={showEsmSign}
        onClose={() => setShowEsmSign(false)}
        onConfirm={handleESignConfirm}
        saving={false}
      />
    </div>
  );
}
