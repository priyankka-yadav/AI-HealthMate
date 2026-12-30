import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import {
  HeartPulse,
  Home,
  LayoutDashboard,
  Brain,
  Pill,
  FileText,
  Hospital,
  Droplets,
  Vault,
  User,
  Info,
  X,
  LogOut,
} from "lucide-react";

import "./Sidebar.css";

function Sidebar() {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  const menu = [
      { name: "home", path: "/", icon: Home },
      { name: "dashboard", path: "/dashboard", icon: LayoutDashboard },
      { name: "healthProfile", path: "/health-profile", icon: HeartPulse },
      { name: "diseasePrediction", path: "/disease-prediction", icon: Brain },
      { name: "medicineAssistant", path: "/medicines", icon: Pill },
      { name: "reportAnalyzer", path: "/report-analyzer", icon: FileText },
      { name: "healthcareServices", path: "/healthcare-services", icon: Hospital },
      { name: "bloodSupport", path: "/blood-support", icon: Droplets },
      { name: "myHealth", path: "/my-health", icon: HeartPulse },
      { name: "medicalVault", path: "/medical-vault", icon: Vault },
      { name: "profile", path: "/profile", icon: User },
      { name: "about", path: "/about", icon: Info },
  ];

  const handleNavigate = () => {
    setOpen(false);
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/auth", { replace: true });
  };

  return (
    <>
      {/* 3 DOT BUTTON */}

      <button
        className="sidebar-menu-button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* DARK OVERLAY */}

      {open && (
        <div
          className="sidebar-overlay"
          onClick={() => setOpen(false)}
        ></div>
      )}

      {/* SIDEBAR */}

      <aside className={`health-sidebar ${open ? "sidebar-open" : ""}`}>
        {/* HEADER */}

        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">
              <HeartPulse size={22} />
            </div>

            <div>
              <strong>AI HealthMate</strong>
              <span>{t("smartHealthcare")}</span>
            </div>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setOpen(false)}
          >
            <X size={21} />
          </button>
        </div>

        {/* MENU */}

        <div className="sidebar-content">
          <p className="sidebar-title">
              {t("healthcare")}
          </p>
        <div className="sidebar-language">
          <label htmlFor="language-select">
            {t("language")}
          </label>

          <select
            id="language-select"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
            <option value="en">English</option>
            <option value="hi">हिंदी</option>
            <option value="hinglish">Hinglish</option>
          </select>
        </div>

          <nav className="sidebar-nav">
            {menu.map((item) => {
              const Icon = item.icon;

              const active =
                location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={handleNavigate}
                  className={`sidebar-link ${
                    active ? "active" : ""
                  }`}
                >
                  <Icon size={18} />

                  <span>{t(item.name)}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* FOOTER */}

        <div className="sidebar-footer">
          {isAuthenticated && (
            <button className="sidebar-logout" onClick={handleLogout}>
              <LogOut size={17} />
              <span>{t("logout")}</span>x
            </button>
          )}

          <div className="sidebar-safety">
            <HeartPulse size={18} />

            <div>
              <strong>{t("healthInformation")}</strong>
              <p>{t("AI-assisted information is for educational purposes and does not replace professional medical advice.")}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
