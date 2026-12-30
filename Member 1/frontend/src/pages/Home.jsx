
import React from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronRight,
  Droplets,
  FileText,
  HeartPulse,
  Hospital,
  Pill,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";

import { useLanguage } from "../i18n/LanguageContext.jsx";
import "./Home.css";

const COPY = {
  en: {
    heroBadge: "AI-Powered Healthcare",
    heroTitle: "Healthcare that",
    heroHighlight: "understands you.",
    heroDescription:
      "AI HealthMate brings smart healthcare tools together so you can explore symptoms, medicines, medical reports and healthcare resources from one simple platform.",
    checkSymptoms: "Check Your Symptoms",
    exploreDashboard: "Explore Dashboard",
    easyToUse: "Easy to use",
    privacyFocused: "Privacy focused",
    aiAssisted: "AI assisted",
    healthCenter: "Health Center",
    active: "Active",
    healthScore: "Health Score",
    yourHealthProfile: "YOUR HEALTH PROFILE",
    lookingGood: "Looking good",
    healthInfo: "Your health information is organized and ready to explore.",
    vitals: "Vitals",
    updated: "Updated",
    medicines: "Medicines",
    reports: "Reports",
    saved: "Saved",
    protected: "Protected",
    dataMatters: "Your data matters",
    smartHealthcare: "SMART HEALTHCARE",
    featuresTitle: "Everything you need,",
    featuresHighlight: " in one place.",
    featuresDescription:
      "Choose from a collection of healthcare tools designed to make your health information easier to access.",
    features: [
      {
        title: "Disease Prediction",
        text: "Analyze symptoms and explore AI-assisted health insights.",
      },
      {
        title: "Medicine Assistant",
        text: "Explore medicine information and useful safety details.",
      },
      {
        title: "Report Analyzer",
        text: "Understand important information from your medical reports.",
      },
      {
        title: "Healthcare Services",
        text: "Explore useful healthcare services and medical resources.",
      },
      {
        title: "Blood Support",
        text: "Access blood-related support information and resources.",
      },
    ],
    explore: "Explore",
    onePlatform: "ONE SMART PLATFORM",
    smartTitle: "Make healthcare",
    smartHighlight: "simpler.",
    smartDescription:
      "AI HealthMate connects multiple healthcare utilities through a clean and easy-to-use interface.",
    smartPoints: [
      "Simple healthcare experience",
      "AI-assisted information",
      "Medical reports and medicines",
      "Healthcare resources in one place",
    ],
    atYourFingertips: "At your fingertips",
    aiInsights: "AI Insights",
    getStartedTitle: "Your health journey",
    getStartedHighlight: "starts here.",
    getStartedDescription:
      "Explore AI HealthMate and discover a simpler way to access your healthcare tools.",
    getStarted: "Get Started",
    footerText: "Healthcare information made simpler with AI.",
    disclaimer:
      "AI HealthMate provides informational assistance and does not replace professional medical advice, diagnosis or treatment.",
  },

  hi: {
    heroBadge: "AI आधारित हेल्थकेयर",
    heroTitle: "ऐसी स्वास्थ्य सेवा जो",
    heroHighlight: " आपको समझे।",
    heroDescription:
      "AI HealthMate स्मार्ट हेल्थकेयर टूल्स को एक साथ लाता है, जिससे आप एक ही आसान प्लेटफॉर्म पर लक्षणों, दवाइयों, मेडिकल रिपोर्ट और स्वास्थ्य सेवाओं की जानकारी प्राप्त कर सकते हैं।",
    checkSymptoms: "लक्षणों की जांच करें",
    exploreDashboard: "डैशबोर्ड देखें",
    easyToUse: "उपयोग में आसान",
    privacyFocused: "प्राइवेसी सुरक्षित",
    aiAssisted: "AI सहायता",
    healthCenter: "हेल्थ सेंटर",
    active: "सक्रिय",
    healthScore: "हेल्थ स्कोर",
    yourHealthProfile: "आपकी हेल्थ प्रोफाइल",
    lookingGood: "सब अच्छा दिख रहा है",
    healthInfo: "आपकी स्वास्थ्य जानकारी व्यवस्थित है और देखने के लिए तैयार है।",
    vitals: "वाइटल्स",
    updated: "अपडेटेड",
    medicines: "दवाइयां",
    reports: "रिपोर्ट्स",
    saved: "सेव की गई",
    protected: "सुरक्षित",
    dataMatters: "आपका डेटा महत्वपूर्ण है",
    smartHealthcare: "स्मार्ट हेल्थकेयर",
    featuresTitle: "आपकी जरूरत की हर सुविधा,",
    featuresHighlight: " एक ही जगह।",
    featuresDescription:
      "स्वास्थ्य जानकारी को आसानी से प्राप्त करने के लिए बनाए गए हेल्थकेयर टूल्स में से चुनें।",
    features: [
      {
        title: "बीमारी की भविष्यवाणी",
        text: "लक्षणों का विश्लेषण करें और AI की सहायता से स्वास्थ्य संबंधी जानकारी प्राप्त करें।",
      },
      {
        title: "मेडिसिन असिस्टेंट",
        text: "दवाइयों की जानकारी और उनसे जुड़ी जरूरी सावधानियां जानें।",
      },
      {
        title: "रिपोर्ट एनालाइज़र",
        text: "अपनी मेडिकल रिपोर्ट से महत्वपूर्ण जानकारी समझें।",
      },
      {
        title: "हेल्थकेयर सेवाएं",
        text: "उपयोगी स्वास्थ्य सेवाओं और मेडिकल सुविधाओं को खोजें।",
      },
      {
        title: "ब्लड सपोर्ट",
        text: "ब्लड से जुड़ी सहायता और उपयोगी जानकारी प्राप्त करें।",
      },
    ],
    explore: "देखें",
    onePlatform: "एक स्मार्ट प्लेटफॉर्म",
    smartTitle: "हेल्थकेयर को बनाएं",
    smartHighlight: " आसान।",
    smartDescription:
      "AI HealthMate कई हेल्थकेयर सुविधाओं को एक साफ और आसान इंटरफेस के माध्यम से जोड़ता है।",
    smartPoints: [
      "आसान हेल्थकेयर अनुभव",
      "AI की सहायता से जानकारी",
      "मेडिकल रिपोर्ट और दवाइयां",
      "एक ही जगह पर स्वास्थ्य सेवाएं",
    ],
    atYourFingertips: "आपकी पहुंच में",
    aiInsights: "AI जानकारी",
    getStartedTitle: "आपकी स्वास्थ्य यात्रा",
    getStartedHighlight: " यहां से शुरू होती है।",
    getStartedDescription:
      "AI HealthMate को एक्सप्लोर करें और हेल्थकेयर सुविधाओं का आसान अनुभव प्राप्त करें।",
    getStarted: "शुरू करें",
    footerText: "AI के साथ स्वास्थ्य संबंधी जानकारी को आसान बनाएं।",
    disclaimer:
      "AI HealthMate जानकारी प्रदान करने में सहायता करता है। यह किसी डॉक्टर की सलाह, मेडिकल डायग्नोसिस या इलाज का विकल्प नहीं है।",
  },

  hinglish: {
    heroBadge: "AI-Powered Healthcare",
    heroTitle: "Healthcare jo",
    heroHighlight: " aapko samjhe.",
    heroDescription:
      "AI HealthMate smart healthcare tools ko ek saath laata hai, jisse aap symptoms, medicines, medical reports aur healthcare resources ko ek simple platform par explore kar sakte hain.",
    checkSymptoms: "Symptoms Check Karein",
    exploreDashboard: "Dashboard Explore Karein",
    easyToUse: "Use karna easy",
    privacyFocused: "Privacy focused",
    aiAssisted: "AI assisted",
    healthCenter: "Health Center",
    active: "Active",
    healthScore: "Health Score",
    yourHealthProfile: "YOUR HEALTH PROFILE",
    lookingGood: "Sab achha lag raha hai",
    healthInfo: "Aapki health information organized hai aur explore karne ke liye ready hai.",
    vitals: "Vitals",
    updated: "Updated",
    medicines: "Medicines",
    reports: "Reports",
    saved: "Saved",
    protected: "Protected",
    dataMatters: "Aapka data important hai",
    smartHealthcare: "SMART HEALTHCARE",
    featuresTitle: "Aapki har zaroorat,",
    featuresHighlight: " ek hi place par.",
    featuresDescription:
      "Healthcare tools mein se choose karein jo aapki health information ko easily access karne mein help karte hain.",
    features: [
      {
        title: "Disease Prediction",
        text: "Symptoms analyze karein aur AI-assisted health insights explore karein.",
      },
      {
        title: "Medicine Assistant",
        text: "Medicines ki information aur useful safety details jaanein.",
      },
      {
        title: "Report Analyzer",
        text: "Apni medical reports se important information samjhein.",
      },
      {
        title: "Healthcare Services",
        text: "Useful healthcare services aur medical resources explore karein.",
      },
      {
        title: "Blood Support",
        text: "Blood-related support information aur resources access karein.",
      },
    ],
    explore: "Explore",
    onePlatform: "ONE SMART PLATFORM",
    smartTitle: "Healthcare ko banayein",
    smartHighlight: " simpler.",
    smartDescription:
      "AI HealthMate multiple healthcare utilities ko ek clean aur easy-to-use interface ke through connect karta hai.",
    smartPoints: [
      "Simple healthcare experience",
      "AI-assisted information",
      "Medical reports aur medicines",
      "Healthcare resources ek hi place par",
    ],
    atYourFingertips: "Aapki fingertips par",
    aiInsights: "AI Insights",
    getStartedTitle: "Aapki health journey",
    getStartedHighlight: " yahan se start hoti hai.",
    getStartedDescription:
      "AI HealthMate explore karein aur healthcare tools access karne ka simpler way discover karein.",
    getStarted: "Get Started",
    footerText: "AI ke saath healthcare information ko banayein simpler.",
    disclaimer:
      "AI HealthMate informational assistance provide karta hai. Ye professional medical advice, diagnosis ya treatment ka replacement nahi hai.",
  },
};

const featureLinks = [
  { icon: Brain, link: "/disease-prediction" },
  { icon: Pill, link: "/medicines" },
  { icon: FileText, link: "/report-analyzer" },
  { icon: Hospital, link: "/healthcare-services" },
  { icon: Droplets, link: "/blood-support" },
];

function Home() {
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  return (
    <div className="home-page">
      {/* HERO */}
      <section className="hero-section">
        <div className="hero-glow glow-one"></div>
        <div className="hero-glow glow-two"></div>

        <div className="hero-container">
          {/* LEFT */}
          <div className="hero-copy">
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>{t.heroBadge}</span>
            </div>

            <h1>
              {t.heroTitle}
              <br />
              <span>{t.heroHighlight}</span>
            </h1>

            <p className="hero-description">{t.heroDescription}</p>

            <div className="hero-actions">
              <Link to="/disease-prediction" className="main-action">
                <Brain size={18} />
                {t.checkSymptoms}
                <ArrowRight size={17} />
              </Link>

              <Link to="/dashboard" className="outline-action">
                {t.exploreDashboard}
              </Link>
            </div>

            <div className="hero-points">
              <div>
                <CheckCircle2 size={17} />
                {t.easyToUse}
              </div>

              <div>
                <ShieldCheck size={17} />
                {t.privacyFocused}
              </div>

              <div>
                <Activity size={17} />
                {t.aiAssisted}
              </div>
            </div>
          </div>

          {/* RIGHT VISUAL */}
          <div className="hero-visual">
            <div className="visual-ring ring-one"></div>
            <div className="visual-ring ring-two"></div>

            <div className="health-panel">
              <div className="panel-header">
                <div className="panel-brand">
                  <div className="brand-mark">
                    <HeartPulse size={19} />
                  </div>

                  <div>
                    <small>AI HEALTHMATE</small>
                    <strong>{t.healthCenter}</strong>
                  </div>
                </div>

                <div className="online-status">
                  <span></span>
                  {t.active}
                </div>
              </div>

              <div className="health-main">
                <div className="health-score">
                  <div className="score-circle">
                    <HeartPulse size={21} />
                    <strong>82</strong>
                    <small>{t.healthScore}</small>
                  </div>
                </div>

                <div className="health-details">
                  <span className="detail-label">
                    {t.yourHealthProfile}
                  </span>

                  <h3>{t.lookingGood}</h3>

                  <div className="score-bar">
                    <span></span>
                  </div>

                  <p>{t.healthInfo}</p>
                </div>
              </div>

              <div className="quick-tools">
                <div className="quick-tool">
                  <Activity size={18} />
                  <div>
                    <b>{t.vitals}</b>
                    <small>{t.updated}</small>
                  </div>
                </div>

                <div className="quick-tool">
                  <Pill size={18} />
                  <div>
                    <b>{t.medicines}</b>
                    <small>{t.active}</small>
                  </div>
                </div>

                <div className="quick-tool">
                  <FileText size={18} />
                  <div>
                    <b>{t.reports}</b>
                    <small>{t.saved}</small>
                  </div>
                </div>
              </div>
            </div>

            {/* FLOATING SECURITY */}
            <div className="floating-info info-two">
              <div className="floating-icon">
                <ShieldCheck size={18} />
              </div>

              <div>
                <b>{t.protected}</b>
                <span>{t.dataMatters}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="feature-section">
        <div className="feature-intro">
          <div className="eyebrow">
            <Stethoscope size={15} />
            {t.smartHealthcare}
          </div>

          <h2>
            {t.featuresTitle}
            <span>{t.featuresHighlight}</span>
          </h2>

          <p>{t.featuresDescription}</p>
        </div>

        <div className="feature-grid">
          {featureLinks.map((feature, index) => {
            const Icon = feature.icon;
            const content = t.features[index];

            return (
              <Link
                key={feature.link}
                to={feature.link}
                className="feature-box"
              >
                <div className="feature-number">0{index + 1}</div>

                <div className="feature-icon">
                  <Icon size={23} />
                </div>

                <h3>{content.title}</h3>

                <p>{content.text}</p>

                <div className="feature-link">
                  {t.explore}
                  <ChevronRight size={16} />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* SMART SECTION */}
      <section className="smart-section">
        <div className="smart-container">
          <div className="smart-content">
            <div className="eyebrow">
              <HeartPulse size={15} />
              {t.onePlatform}
            </div>

            <h2>
              {t.smartTitle}
              <br />
              <span>{t.smartHighlight}</span>
            </h2>

            <p>{t.smartDescription}</p>

            <div className="smart-list">
              {t.smartPoints.map((point, index) => (
                <div key={index}>
                  <CheckCircle2 size={17} />
                  {point}
                </div>
              ))}
            </div>
          </div>

          <div className="smart-visual">
            <div className="smart-circle">
              <div className="smart-center">
                <HeartPulse size={42} />
                <strong>Health</strong>
                <small>{t.atYourFingertips}</small>
              </div>
            </div>

            <div className="smart-chip chip-one">
              <Brain size={17} />
              {t.aiInsights}
            </div>

            <div className="smart-chip chip-two">
              <FileText size={17} />
              {t.reports}
            </div>

            <div className="smart-chip chip-three">
              <Pill size={17} />
              {t.medicines}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="final-section">
        <div className="final-icon">
          <HeartPulse size={28} />
        </div>

        <h2>
          {t.getStartedTitle}
          <br />
          {t.getStartedHighlight}
        </h2>

        <p>{t.getStartedDescription}</p>

        <Link to="/dashboard" className="main-action final-button">
          {t.getStarted}
          <ArrowRight size={18} />
        </Link>
      </section>

      {/* FOOTER */}
      <footer className="health-footer">
        <div>
          <HeartPulse size={17} />
          <span>AI HealthMate</span>
        </div>

        <p>{t.footerText}</p>
      </footer>

      <div className="medical-disclaimer">
        <ShieldCheck size={15} />
        {t.disclaimer}333
      </div>
    </div>
  );
}

export default Home;
