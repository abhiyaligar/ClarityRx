import { Bot, Upload } from "lucide-react";

export default function CopilotDrawer() {
  return (
    <div className="h-full flex flex-col bg-white/[0.02] border-l border-white/10">
      <div className="border-b border-white/10 px-4 py-3 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center">
          <Bot className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div>
          <span className="text-sm font-semibold text-slate-200">AIVOA Copilot</span>
          <p className="text-[10px] text-slate-500">AI-Powered Assistant</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0 mt-0.5">
            <Bot className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 max-w-[90%]">
            <p className="text-sm text-slate-300 leading-relaxed">
              Ready to process new complaints. You can paste the raw email from the customer, or upload a PDF of the complaint report. I will extract the data and run the initial risk assessment.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-all duration-200"
            title="Upload document"
          >
            <Upload className="w-4 h-4" />
          </button>
          <div className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-500 cursor-text">
            Type a message or paste text...
          </div>
          <button
            type="button"
            className="w-8 h-8 bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center justify-center transition-all duration-200 disabled:opacity-50"
            disabled
          >
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <p className="text-[10px] text-slate-600 text-center mt-2">
          Drop PDF or image files here for OCR processing
        </p>
      </div>
    </div>
  );
}
