
import { useEffect, useState } from "react";
import {
  HeartHandshake,
  LockKeyhole,
  UserRound,
  ShieldCheck,
  ArrowRight,
  ChevronRight,
  FileHeart,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { getDashboardData } from "../services/healthApi.js";
import "./Dashboard.css";

const Dashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardError, setDashboardError] = useState(false);

  useEffect(() => {
    let active = true;

    getDashboardData()
      .then((data) => {
        if (active) setDashboardData(data);
      })
      .catch(() => {
        if (active) setDashboardError(true);
      });

    return () => {
      active = false;
    };
  }, []);

  const userName = dashboardData?.user?.name || user?.name || "User";

  const savedHealthDetails = dashboardData
    ? [
        dashboardData.health_summary?.bmi != null &&
          `${t("bmi")}: ${dashboardData.health_summary.bmi}`,
        dashboardData.profile?.age != null &&
          `${t("age")}: ${dashboardData.profile.age}`,
        dashboardData.profile?.gender &&
          `${t("gender")}: ${dashboardData.profile.gender}`,
        dashboardData.profile?.blood_group &&
          `${t("bloodGroup")}: ${dashboardData.profile.blood_group}`,
        dashboardData.profile?.height != null &&
          `${t("height")}: ${dashboardData.profile.height} cm`,
        dashboardData.profile?.weight != null &&
          `${t("weight")}: ${dashboardData.profile.weight} kg`,
      ].filter(Boolean)
    : [];

  const healthSections = [
    {
      key: "healthProfile",
      description: "healthProfileDescription",
      icon: UserRound,
      link: "/health-profile",
      className: "profile-card",
    },
    {
      key: "myHealth",
      description: "myHealthDescription",
      icon: HeartHandshake,
      link: "/my-health",
      className: "health-card",
    },
    {
      key: "medicalVault",
      description: "medicalVaultDescription",
      icon: FileHeart,
      link: "/medical-vault",
      className: "vault-card",
    },
  ];

  return (
    <div className="dashboard-page">

      {/* HEADER */}
      <section className="dashboard-header">
        <div className="welcome-area">
          <div className="user-avatar">
            {userName.charAt(0).toUpperCase()}
          </div>

          <div>
            <p className="dashboard-label">AI HEALTHMATE</p>

            <h1>
              {t("welcomeBack")}, {userName}
            </h1>

            <p className="welcome-text">
              {t("dashboardWelcomeDescription")}
            </p>
          </div>
        </div>

        <Link to="/profile" className="profile-btn">
          <UserRound size={18} />
          {t("myProfile")}
        </Link>
      </section>

      {/* MY HEALTH */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">
              {t("yourHealth")}
            </span>

            <h2>{t("myHealth")}</h2>

            <p>{t("myHealthSectionDescription")}</p>

            {savedHealthDetails.length ? (
              <p className="welcome-text" aria-live="polite">
                {savedHealthDetails.join(" · ")}
              </p>
            ) : dashboardError ? (
              <p className="welcome-text" role="alert">
                {t("dashboardLoadError")}
              </p>
            ) : dashboardData ? (
              <p className="welcome-text">
                {t("noSavedHealthInformation")}
              </p>
            ) : null}
          </div>
        </div>

        <div className="health-grid">
          {healthSections.map((item) => {
            const Icon = item.icon;

            return (
              <Link
                to={item.link}
                key={item.key}
                className={`health-card ${item.className}`}
              >
                <div className="health-icon">
                  <Icon size={24} />
                </div>

                <div className="health-card-content">
                  <h3>{t(item.key)}</h3>
                  <p>{t(item.description)}</p>
                </div>

                <div className="card-arrow">
                  <ChevronRight size={18} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SECURITY + ABOUT */}
      <section className="dashboard-bottom">

        {/* Security */}
        <div className="info-card security-card">
          <div className="info-icon security-icon">
            <LockKeyhole size={24} />
          </div>

          <div className="info-content">
            <h3>{t("privacyMatters")}</h3>

            <p>{t("privacyDescription")}</p>
          </div>

          <div className="secure-badge">
            <ShieldCheck size={15} />
            {t("secure")}
          </div>
        </div>

        {/* About */}
        <div className="info-card about-card">
          <div className="info-icon about-icon">
            <HeartHandshake size={24} />
          </div>

          <div className="info-content">
            <h3>{t("aboutHealthMate")}</h3>

            <p>{t("aboutHealthMateDescription")}</p>
          </div>

          <Link to="/about" className="about-link">
            {t("learnMore")}
            <ArrowRight size={16} />
          </Link>
        </div>

      </section>

      {/* DISCLAIMER */}
      <div className="dashboard-disclaimer">
        <strong>{t("important")}:</strong>{" "}
        {t("dashboardDisclaimer")}
      </div>

    </div>
  );
};

export default Dashboard;
