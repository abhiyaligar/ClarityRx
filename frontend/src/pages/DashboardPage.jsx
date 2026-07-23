import Navbar from "../components/Navbar";
import ComplaintForm from "../components/ComplaintForm";
import CopilotDrawer from "../components/CopilotDrawer";

export default function DashboardPage() {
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
              <span className="ml-auto text-[11px] font-medium text-amber-400 bg-amber-500/10 border border-amber-500/30 rounded-full px-3 py-1 shrink-0">
                Pending Triage
              </span>
            </div>

            <ComplaintForm />
          </div>
        </div>

        <div className="w-[400px] shrink-0 hidden lg:block">
          <CopilotDrawer />
        </div>
      </div>
    </div>
  );
}
