
import { useState } from "react";

import {
  HeartPulse,
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";

import "./Auth.css";

function Auth() {
  const { t } = useLanguage();

  const navigate = useNavigate();
  const location = useLocation();

  const { signin, signup, authError } = useAuth();

  const [mode, setMode] = useState("signin");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from || "/dashboard";

  // FORM SUBMIT

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (mode === "signup" && !name.trim()) {
      setError(t("pleaseEnterName"));
      return;
    }

    if (!email.trim()) {
      setError(t("pleaseEnterEmail"));
      return;
    }

    if (!password.trim()) {
      setError(t("pleaseEnterPassword"));
      return;
    }

    if (password.length < 6) {
      setError(t("passwordLengthError"));
      return;
    }

    setSubmitting(true);

    try {
      if (mode === "signup") {
        await signup({ name, email, password });
      } else {
        await signin({ email, password });
      }

      navigate(redirectTo, { replace: true });

    } catch (requestError) {
      setError(requestError.message || t("authGenericError"));

    } finally {
      setSubmitting(false);
    }
  };

  // SWITCH SIGN IN / SIGN UP

  const switchMode = () => {
    setError("");

    setName("");
    setEmail("");
    setPassword("");

    setShowPassword(false);

    setMode(
      mode === "signin" ? "signup" : "signin"
    );
  };

  return (
    <div className="auth-page">

      <div className="auth-card">

        {/* LEFT BRAND SECTION */}

        <div className="auth-brand-section">

          <div className="auth-brand-content">

            <div className="auth-logo">
              <HeartPulse size={34} />
            </div>

            <h1>AI HealthMate</h1>

            <p>{t("smartHealthcare")}</p>

            <div className="auth-brand-heart">

              <HeartPulse size={18} />

              <span>
                {t("yourHealth")}
              </span>

            </div>

            <div className="auth-brand-description">

              <p>
                {t("brandDescription")}
              </p>

            </div>

          </div>

        </div>

        {/* RIGHT FORM SECTION */}

        <div className="auth-form-section">

          {/* HEADING */}

          <div className="auth-heading">

            <div className="auth-small-title">
              {mode === "signin"
                ? t("authWelcome")
                : t("authGetStarted")}
            </div>

            <h2>
              {mode === "signin"
                ? t("authSignInHeading")
                : t("authSignUpHeading")}
            </h2>

            <p>
              {mode === "signin"
                ? t("authSignInDescription")
                : t("authSignUpDescription")}
            </p>

          </div>

          {/* FORM */}

          <form onSubmit={handleSubmit}>

            {/* NAME */}

            {mode === "signup" && (

              <div className="auth-field">

                <label>{t("fullName")}</label>

                <div className="auth-input">

                  <User size={17} />

                  <input
                    type="text"
                    placeholder={t("enterFullName")}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />

                </div>

              </div>

            )}

            {/* EMAIL */}

            <div className="auth-field">

              <label>{t("emailAddress")}</label>

              <div className="auth-input">

                <Mail size={17} />

                <input
                  type="email"
                  placeholder={t("enterEmail")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />

              </div>

            </div>

            {/* PASSWORD */}

            <div className="auth-field">

              <label>{t("password")}</label>

              <div className="auth-input">

                <Lock size={17} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("enterPassword")}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />

                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >

                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}

                </button>

              </div>

            </div>

            {/* PASSWORD INFO */}

            {mode === "signup" && (

              <div className="auth-password-info">
                {t("passwordInfo")}
              </div>

            )}

            {/* ERROR */}

            {(error || authError) && (

              <div className="auth-error">
                {error || authError}
              </div>

            )}

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="auth-submit"
              disabled={submitting}
            >

              <span>
                {mode === "signin"
                  ? (submitting ? t("signingIn") : t("signIn"))
                  : (submitting ? t("creatingAccount") : t("createAccount"))}
              </span>

              <ArrowRight size={16} />

            </button>

          </form>

          {/* SWITCH SIGN IN / SIGN UP */}

          <div className="auth-switch">

            <span>
              {mode === "signin"
                ? t("noAccount")
                : t("alreadyAccount")}
            </span>

            <button
              type="button"
              onClick={switchMode}
            >
              {mode === "signin"
                ? t("signUp")
                : t("signIn")}
            </button>

          </div>

          {/* SECURITY */}

          <div className="auth-security">

            <div className="auth-security-icon">
              <ShieldCheck size={16} />
            </div>

            <div>

              <strong>
                {t("healthmateSecurity")}
              </strong>

              <span>
                {t("securityMessage")}
              </span>

            </div>

          </div>

          {/* BACK HOME */}

          <button
            type="button"
            className="auth-home"
            onClick={() => navigate("/")}
          >
            {t("backHome")}
          </button>

        </div>

      </div>

    </div>
  );
}

export default Auth;
