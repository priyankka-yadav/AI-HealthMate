
import React from "react";
import {
  HeartPulse,
  Brain,
  ShieldCheck,
  Activity,
  FileText,
  Hospital,
  Pill,
  Droplets,
  Sparkles,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

import { useLanguage } from "../i18n/LanguageContext.jsx";
import "./About.css";

const COPY = {
  en: {
    eyebrow: "ABOUT AI HEALTHMATE",
    heroTitle: "Healthcare made",
    heroHighlight: " simpler.",
    heroDescription:
      "AI HealthMate is a smart healthcare platform designed to bring useful health tools, medical information and personal health management features together in one place.",
    exploreDashboard: "Explore Dashboard",
    healthProfile: "Health Profile",
    purpose: "OUR PURPOSE",
    introTitle: "One place for your",
    introHighlight: " health journey.",
    introDescription:
      "Managing health information can sometimes feel complicated. AI HealthMate brings different healthcare-related tools together so that users can access, organize and understand their health information through a simple interface.",
    whatYouCanDo: "WHAT YOU CAN DO",
    featuresTitle: "Everything in one",
    featuresHighlight: " place.",
    featuresDescription:
      "Explore the different healthcare features available inside AI HealthMate.",
    features: [
      {
        title: "AI Health Assistant",
        text: "Get health-related information and guidance through an easy-to-use AI assistant.",
      },
      {
        title: "Medicine Assistant",
        text: "Keep medicine-related information organized and easier to access.",
      },
      {
        title: "Report Analyzer",
        text: "Upload medical reports and view extracted information in a readable format.",
      },
      {
        title: "Nearby Healthcare",
        text: "Explore healthcare services and useful medical resources.",
      },
      {
        title: "Blood Support",
        text: "Access blood-support related features from one dedicated place.",
      },
      {
        title: "Health Tracking",
        text: "Keep track of important health-related information over time.",
      },
    ],
    designedWithCare: "DESIGNED WITH CARE",
    valuesTitle: "Technology with a",
    valuesHighlight: " human touch.",
    valuesDescription:
      "AI HealthMate focuses on making healthcare-related technology easier to understand and simpler to use. The platform is designed around accessibility, organization and a clean user experience.",
    values: [
      {
        title: "Simple experience",
        text: "Clean interfaces designed to make features easy to navigate.",
      },
      {
        title: "Organized health information",
        text: "Keep important healthcare information and documents together.",
      },
      {
        title: "User-focused design",
        text: "Built around a straightforward and accessible experience.",
      },
    ],
    important: "IMPORTANT",
    safetyTitle: "Health information should be handled responsibly.",
    safetyDescription:
      "AI-generated information and digital healthcare tools are intended to support education and organization. They should not be considered a replacement for a qualified healthcare professional, diagnosis or emergency medical care.",
    ctaTitle: "Your health journey,",
    ctaHighlight: " organized.",
    ctaDescription:
      "Explore AI HealthMate and discover the healthcare tools available to you.",
    goDashboard: "Go to Dashboard",
    footerText: "Smart Healthcare • Designed for a simpler experience",
    healthMate: "Smart healthcare",
  },

  hi: {
    eyebrow: "AI HEALTHMATE के बारे में",
    heroTitle: "स्वास्थ्य सेवाओं को बनाएं",
    heroHighlight: " आसान।",
    heroDescription:
      "AI HealthMate एक स्मार्ट हेल्थकेयर प्लेटफॉर्म है, जो उपयोगी स्वास्थ्य टूल्स, मेडिकल जानकारी और व्यक्तिगत स्वास्थ्य प्रबंधन सुविधाओं को एक ही जगह उपलब्ध कराता है।",
    exploreDashboard: "डैशबोर्ड देखें",
    healthProfile: "हेल्थ प्रोफाइल",
    purpose: "हमारा उद्देश्य",
    introTitle: "आपकी स्वास्थ्य यात्रा के लिए",
    introHighlight: " एक ही जगह।",
    introDescription:
      "स्वास्थ्य संबंधी जानकारी को मैनेज करना कभी-कभी मुश्किल हो सकता है। AI HealthMate अलग-अलग हेल्थकेयर टूल्स को एक साथ लाता है, ताकि उपयोगकर्ता अपनी स्वास्थ्य जानकारी को आसानी से देख, व्यवस्थित और समझ सकें।",
    whatYouCanDo: "आप क्या कर सकते हैं",
    featuresTitle: "सब कुछ एक ही",
    featuresHighlight: " जगह पर।",
    featuresDescription:
      "AI HealthMate में उपलब्ध अलग-अलग हेल्थकेयर सुविधाओं को जानें।",
    features: [
      {
        title: "AI हेल्थ असिस्टेंट",
        text: "आसान AI असिस्टेंट के माध्यम से स्वास्थ्य संबंधी जानकारी और मार्गदर्शन प्राप्त करें।",
      },
      {
        title: "मेडिसिन असिस्टेंट",
        text: "दवाइयों से जुड़ी जानकारी को व्यवस्थित रखें और आसानी से प्राप्त करें।",
      },
      {
        title: "रिपोर्ट एनालाइज़र",
        text: "मेडिकल रिपोर्ट अपलोड करें और उससे निकाली गई जानकारी आसानी से देखें।",
      },
      {
        title: "नज़दीकी हेल्थकेयर",
        text: "आस-पास की स्वास्थ्य सेवाओं और उपयोगी मेडिकल सुविधाओं को खोजें।",
      },
      {
        title: "ब्लड सपोर्ट",
        text: "एक ही जगह पर ब्लड सपोर्ट से जुड़ी सुविधाओं का उपयोग करें।",
      },
      {
        title: "हेल्थ ट्रैकिंग",
        text: "समय के साथ अपनी महत्वपूर्ण स्वास्थ्य जानकारी का रिकॉर्ड रखें।",
      },
    ],
    designedWithCare: "ध्यानपूर्वक डिज़ाइन किया गया",
    valuesTitle: "तकनीक के साथ",
    valuesHighlight: " मानवीय सोच।",
    valuesDescription:
      "AI HealthMate का उद्देश्य हेल्थकेयर तकनीक को समझना और उपयोग करना आसान बनाना है। यह प्लेटफॉर्म आसान पहुंच, व्यवस्थित जानकारी और बेहतर यूज़र अनुभव को ध्यान में रखकर बनाया गया है।",
    values: [
      {
        title: "आसान अनुभव",
        text: "साफ और सरल इंटरफेस, जिससे सभी सुविधाओं का उपयोग आसान हो।",
      },
      {
        title: "व्यवस्थित स्वास्थ्य जानकारी",
        text: "महत्वपूर्ण स्वास्थ्य जानकारी और दस्तावेज़ों को एक साथ रखें।",
      },
      {
        title: "यूज़र-केंद्रित डिज़ाइन",
        text: "सरल और आसानी से उपयोग किए जाने वाले अनुभव के लिए बनाया गया।",
      },
    ],
    important: "महत्वपूर्ण सूचना",
    safetyTitle: "स्वास्थ्य संबंधी जानकारी का उपयोग जिम्मेदारी से करें।",
    safetyDescription:
      "AI द्वारा दी गई जानकारी और डिजिटल हेल्थकेयर टूल्स शिक्षा और जानकारी को व्यवस्थित करने में सहायता के लिए हैं। इन्हें किसी योग्य डॉक्टर, मेडिकल डायग्नोसिस या आपातकालीन चिकित्सा सेवा का विकल्प नहीं मानना चाहिए।",
    ctaTitle: "आपकी स्वास्थ्य यात्रा,",
    ctaHighlight: " व्यवस्थित।",
    ctaDescription:
      "AI HealthMate को एक्सप्लोर करें और उपलब्ध हेल्थकेयर सुविधाओं के बारे में जानें।",
    goDashboard: "डैशबोर्ड पर जाएं",
    footerText: "स्मार्ट हेल्थकेयर • आसान अनुभव के लिए डिज़ाइन किया गया",
    healthMate: "स्मार्ट हेल्थकेयर",
  },

  hinglish: {
    eyebrow: "AI HEALTHMATE KE BAARE MEIN",
    heroTitle: "Healthcare ko banayein",
    heroHighlight: " simpler.",
    heroDescription:
      "AI HealthMate ek smart healthcare platform hai jo useful health tools, medical information aur personal health management features ko ek hi jagah provide karta hai.",
    exploreDashboard: "Dashboard Explore Karein",
    healthProfile: "Health Profile",
    purpose: "HUMARA PURPOSE",
    introTitle: "Aapki health journey ke liye",
    introHighlight: " ek hi jagah.",
    introDescription:
      "Health information manage karna kabhi-kabhi complicated ho sakta hai. AI HealthMate different healthcare tools ko ek saath laata hai, jisse users apni health information ko easily access, organize aur understand kar sakte hain.",
    whatYouCanDo: "AAP KYA KAR SAKTE HAIN",
    featuresTitle: "Sab kuch ek hi",
    featuresHighlight: " place par.",
    featuresDescription:
      "AI HealthMate ke andar available different healthcare features explore karein.",
    features: [
      {
        title: "AI Health Assistant",
        text: "Easy-to-use AI assistant ke through health-related information aur guidance paayein.",
      },
      {
        title: "Medicine Assistant",
        text: "Medicines se related information ko organized rakhein aur easily access karein.",
      },
      {
        title: "Report Analyzer",
        text: "Medical reports upload karein aur extracted information ko easily samjhein.",
      },
      {
        title: "Nearby Healthcare",
        text: "Nearby healthcare services aur useful medical resources explore karein.",
      },
      {
        title: "Blood Support",
        text: "Blood support se related features ko ek dedicated place par access karein.",
      },
      {
        title: "Health Tracking",
        text: "Time ke saath apni important health information ka record maintain karein.",
      },
    ],
    designedWithCare: "CARE KE SAATH DESIGNED",
    valuesTitle: "Technology ke saath",
    valuesHighlight: " human touch.",
    valuesDescription:
      "AI HealthMate ka focus healthcare technology ko samajhna aur use karna easy banana hai. Platform accessibility, organization aur clean user experience ko dhyan mein rakhkar design kiya gaya hai.",
    values: [
      {
        title: "Simple experience",
        text: "Clean interface jisse features navigate karna easy ho.",
      },
      {
        title: "Organized health information",
        text: "Important healthcare information aur documents ko ek saath rakhein.",
      },
      {
        title: "User-focused design",
        text: "Simple aur accessible user experience ko dhyan mein rakhkar banaya gaya hai.",
      },
    ],
    important: "IMPORTANT",
    safetyTitle: "Health information ko responsibly handle karna chahiye.",
    safetyDescription:
      "AI-generated information aur digital healthcare tools education aur information organize karne mein help karte hain. Ye kisi qualified healthcare professional, diagnosis ya emergency medical care ka replacement nahi hain.",
    ctaTitle: "Aapki health journey,",
    ctaHighlight: " organized.",
    ctaDescription:
      "AI HealthMate explore karein aur available healthcare tools ke baare mein jaanein.",
    goDashboard: "Dashboard Par Jaayein",
    footerText: "Smart Healthcare • Ek simpler experience ke liye designed",
    healthMate: "Smart healthcare",
  },
};

function About() {
  const { language } = useLanguage();
  const t = COPY[language] || COPY.en;

  const features = [
    { icon: Brain },
    { icon: Pill },
    { icon: FileText },
    { icon: Hospital },
    { icon: Droplets },
    { icon: Activity },
  ];

  return (
    <div className="about-page">
      {/* HERO */}
      <section className="about-hero">
        <div className="about-hero-content">
          <div className="about-eyebrow">
            <Sparkles size={14} />
            {t.eyebrow}
          </div>

          <h1>
            {t.heroTitle}
            <span>{t.heroHighlight}</span>
          </h1>

          <p>{t.heroDescription}</p>

          <div className="about-hero-buttons">
            <a href="/dashboard" className="about-primary-btn">
              {t.exploreDashboard}
              <ArrowRight size={15} />
            </a>

            <a href="/health-profile" className="about-secondary-btn">
              {t.healthProfile}
            </a>
          </div>
        </div>

        <div className="about-heart-area">
          <div className="heart-glow"></div>

          <div className="about-heart-card">
            <HeartPulse size={62} />
          </div>

          <div className="heart-floating-card">
            <CheckCircle2 size={16} />

            <div>
              <strong>HealthMate</strong>
              <span>{t.healthMate}</span>
            </div>
          </div>
        </div>
      </section>

      {/* INTRO */}
      <section className="about-intro">
        <div className="about-section-label">{t.purpose}</div>

        <h2>
          {t.introTitle}
          <span>{t.introHighlight}</span>
        </h2>

        <p>{t.introDescription}</p>
      </section>

      {/* FEATURES */}
      <section className="about-features">
        <div className="about-section-heading">
          <div>
            <div className="about-section-label">{t.whatYouCanDo}</div>

            <h2>
              {t.featuresTitle}
              <span>{t.featuresHighlight}</span>
            </h2>
          </div>

          <p>{t.featuresDescription}</p>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            const content = t.features[index];

            return (
              <div className="about-feature-card" key={index}>
                <div className="feature-icon">
                  <Icon size={21} />
                </div>

                <div className="feature-number">0{index + 1}</div>

                <h3>{content.title}</h3>

                <p>{content.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* VALUES */}
      <section className="about-values">
        <div className="values-content">
          <div className="about-section-label">{t.designedWithCare}</div>

          <h2>
            {t.valuesTitle}
            <span>{t.valuesHighlight}</span>
          </h2>

          <p>{t.valuesDescription}</p>

          <div className="value-list">
            {t.values.map((value, index) => (
              <div className="value-item" key={index}>
                <div className="value-check">
                  <CheckCircle2 size={17} />
                </div>

                <div>
                  <strong>{value.title}</strong>
                  <span>{value.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="values-visual">
          <div className="values-circle">
            <HeartPulse size={58} />

            <span>
              AI
              <br />
              HealthMate
            </span>
          </div>
        </div>
      </section>

      {/* SAFETY */}
      <section className="about-safety">
        <div className="safety-icon">
          <ShieldCheck size={25} />
        </div>

        <div className="safety-content">
          <div className="about-section-label">{t.important}</div>

          <h2>{t.safetyTitle}</h2>

          <p>{t.safetyDescription}</p>
        </div>
      </section>

      {/* CTA */}
      <section className="about-cta">
        <div className="cta-heart">
          <HeartPulse size={30} />
        </div>

        <h2>
          {t.ctaTitle}
          <span>{t.ctaHighlight}</span>
        </h2>

        <p>{t.ctaDescription}</p>

        <a href="/dashboard" className="about-cta-btn">
          {t.goDashboard}
          <ArrowRight size={15} />
        </a>
      </section>

      {/* FOOTER */}
      <footer className="about-footer">
        <div className="footer-logo">
          <div>
            <HeartPulse size={19} />
          </div>

          <strong>AI HealthMate</strong>
        </div>

        <p>{t.footerText}</p>
      </footer>
    </div>
  );
}

export default About;
