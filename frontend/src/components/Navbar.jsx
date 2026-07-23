import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import { LogOut, Shield, FileText } from "lucide-react";
import { logout } from "../store/slices/authSlice";

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.auth);

  const handleLogout = () => {
    dispatch(logout());
    navigate("/login", { replace: true });
  };

  const isDashboard = location.pathname === "/dashboard";

  return (
    <nav className="border-b border-white/10 bg-white/5 backdrop-blur-xl">
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight">ClarityRx</span>
          <span className="hidden sm:block text-xs text-indigo-400 font-medium bg-indigo-500/10 border border-indigo-500/20 rounded-full px-2 py-0.5">
            Pharma QMS
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(isDashboard ? "/complaints" : "/dashboard?new=1")}
            className={`flex items-center gap-2 text-sm px-3 py-2 rounded-xl transition-all duration-200 ${isDashboard
                ? "text-slate-400 hover:text-white hover:bg-white/10"
                : "text-indigo-400 bg-indigo-500/10 border border-indigo-500/20"
              }`}
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:block">{isDashboard ? "Complaints" : "New Complaint"}</span>
          </button>
          <div className="text-right hidden sm:block ml-2">
            <p className="text-sm font-medium text-white truncate max-w-[180px]">{user?.full_name}</p>
            <p className="text-xs text-slate-400 truncate max-w-[180px]">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-slate-400 hover:text-white text-sm px-3 py-2 rounded-xl hover:bg-white/10 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:block">Sign out</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
