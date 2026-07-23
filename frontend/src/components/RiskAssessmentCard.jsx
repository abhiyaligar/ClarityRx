import { AlertTriangle, ArrowRight, ShieldAlert } from "lucide-react";

const severityStyles = {
  CRITICAL: "bg-red-500/20 border-red-500/40 text-red-400",
  MAJOR: "bg-amber-500/20 border-amber-500/40 text-amber-400",
  MINOR: "bg-blue-500/20 border-blue-500/40 text-blue-400",
  Pending: "bg-slate-500/20 border-slate-500/40 text-slate-400",
};

export default function RiskAssessmentCard({ severity = "Pending", nextAction, assessment }) {
  const borderColor =
    severity === "CRITICAL"
      ? "border-red-500/30"
      : severity === "MAJOR"
        ? "border-amber-500/30"
        : severity === "MINOR"
          ? "border-blue-500/30"
          : "border-slate-500/30";

  return (
    <div className={`border ${borderColor} rounded-xl p-4 bg-white/[0.03]`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-semibold text-slate-200">AI Copilot Risk Assessment</span>
        </div>
        <span
          className={`text-xs font-bold px-3 py-1 rounded-full border ${
            severityStyles[severity] || severityStyles.Pending
          }`}
        >
          {severity === "Pending" ? "Awaiting AI..." : severity}
        </span>
      </div>

      <div className="space-y-2 text-sm">
        <div className="flex items-start gap-2">
          <ArrowRight className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <span className="text-slate-400">Next Action: </span>
            <span className="text-slate-300">
              {nextAction || "Awaiting AI extraction..."}
            </span>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <span className="text-slate-400">Initial Risk: </span>
            <span className="text-slate-300">
              {assessment || "AI will analyze the defect narrative..."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
