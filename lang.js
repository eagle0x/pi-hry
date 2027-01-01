/* Shared Hindi / English language controller for the home and archive pages. */
(function () {
    "use strict";

    const translations = {
        hi: {
            logo: "e-शाखा पुस्तिका", front: "शाखा पुस्तिका",
            front1: "राष्ट्र प्रथम • चरित्र निर्माण • संगठन",
            rss: "राष्ट्रीय स्वयंसेवक संघ, हरियाणा", content: "लेख",
            lcontent: "नवीनतम सामग्री", home: "मुख्य पृष्ठ", discourse: "विमर्श",
            news: "समाचार", activities: "गतिविधियां", panch: "पंच परिवर्तन", archive: "पुरालेख",
            sod: "विमर्श के विषय", txt: "शाखा में होने वाले वैचारिक विमर्श के प्रमुख विषय",
            txtj: "महापुरुषों की जीवनी", ca: "📰 वर्तमान मामले",
            txtca: "इस सप्ताह की प्रमुख घटनाएँ एवं समसामयिक विषय",
            nat: "राष्ट्रीय", inat: "अंतरराष्ट्रीय", game: "खेल", sc: "विज्ञान",
            eco: "अर्थव्यवस्था", env: "पर्यावरण", story: "प्रेरक प्रसंग",
            patrika: "अनुभूति e-पत्रिका", all: "सभी", subhasit: "सुभाषित",
            amrit: "अमृत वचन", geet: "गीत", biography: "जीवनी",
            biographyTitle: "महापुरुषों की जीवनी",
            biographyNote: "पूरा जीवन परिचय पढ़ने के लिए नाम चुनें",
            readMore: "पूरा पढ़ें →", readBiography: "जीवनी पढ़ें →",
            searchPlaceholder: "लेख, गीत और जीवनी खोजें...",
            archiveTitle: "पुरालेख", archiveSubtitle: "शाखा पुस्तिका की पुरानी सामग्री और जीवनियाँ",
            archiveContentTab: "पुरानी सामग्री", archiveBioTab: "जीवनी संग्रह",
            archiveSearch: "पुराने लेख, गीत और जीवनियाँ खोजें...",
            archiveAll: "सभी", archiveOther: "पुराने लेख", archiveEmpty: "इस अवधि में कोई सामग्री उपलब्ध नहीं है।",
            archiveBioIntro: "यहाँ उपलब्ध सभी जीवनियाँ देखी जा सकती हैं।",
            monthItems: "सामग्री", latestWindow: "नवीनतम तीन माह",
            birth: "जन्म", birthPlace: "जन्मस्थान", death: "देहावसान",
            knownFor: "प्रमुख योगदान", lifeIntro: "जीवन परिचय", message: "प्रेरक संदेश",
            biographyUnavailable: "जीवनी उपलब्ध नहीं है।", quote: "प्रेरक विचार",
            name: "शाखा पुस्तिका डिजिटल संस्करण", contact: "संपर्क करें...",
            noResults: "खोज के अनुरूप कोई सामग्री नहीं मिली।",
            loading: "लोड हो रहा है...", collectionCount: "कुल सामग्री"
        },
        en: {
            logo: "e-Shakha Pustika", front: "Shakha Pustika",
            front1: "Nation First • Character Building • Organization",
            rss: "Rashtriya Swayamsevak Sangh, Haryana", content: "Articles",
            lcontent: "Latest Content", home: "Home", discourse: "Discourse",
            news: "News", activities: "Activities", panch: "Panch Parivartan", archive: "Archive",
            sod: "Subjects of Discourse", txt: "Main subjects of ideological discussion in the Shakha",
            txtj: "Biographies of Great Personalities", ca: "📰 Current Affairs",
            txtca: "Major events and current topics of the week",
            nat: "National", inat: "International", game: "Sports", sc: "Science",
            eco: "Economy", env: "Environment", story: "Inspirational Stories",
            patrika: "Anubhuti e-Patrika", all: "All", subhasit: "Subhashit",
            amrit: "Amrit Vachan", geet: "Geet", biography: "Biography",
            biographyTitle: "Biographies of Great Personalities",
            biographyNote: "Select a name to read the complete biography",
            readMore: "Read more →", readBiography: "Read biography →",
            searchPlaceholder: "Search articles, songs and biographies...",
            archiveTitle: "Archive", archiveSubtitle: "Older content and biographies from Shakha Pustika",
            archiveContentTab: "Older Content", archiveBioTab: "Biography Collection",
            archiveSearch: "Search older articles, songs and biographies...",
            archiveAll: "All", archiveOther: "Older Articles", archiveEmpty: "No content is available for this period.",
            archiveBioIntro: "Browse all available biographies here.",
            monthItems: "items", latestWindow: "Latest three months",
            birth: "Born", birthPlace: "Birthplace", death: "Died",
            knownFor: "Major Contributions", lifeIntro: "Life", message: "Inspiring Message",
            biographyUnavailable: "Biography is unavailable.", quote: "Thought for the day",
            name: "Shakha Pustika Digital Edition", contact: "Contact us...",
            noResults: "No matching content was found.",
            loading: "Loading...", collectionCount: "Total items"
        }
    };

    let language = localStorage.getItem("lang") || "hi";
    if (!translations[language]) language = "hi";

    function translate(key) {
        return translations[language]?.[key] || translations.hi[key] || key;
    }

    function applyLanguage(root) {
        const scope = root || document;
        scope.querySelectorAll("[data-key]").forEach((element) => {
            const key = element.dataset.key;
            const value = translate(key);
            if (value) element.textContent = value;
        });
        scope.querySelectorAll("[data-placeholder-key]").forEach((element) => {
            element.placeholder = translate(element.dataset.placeholderKey);
        });
        const button = document.getElementById("floatingLangBtn");
        if (button) button.textContent = language === "hi" ? "EN" : "हि";
        document.documentElement.lang = language;
    }

    function setLanguage(next) {
        language = next === "en" ? "en" : "hi";
        localStorage.setItem("lang", language);
        applyLanguage();
        window.dispatchEvent(new CustomEvent("site-language-change", { detail: { language } }));
    }

    window.SiteLang = {
        get: () => language,
        t: translate,
        apply: applyLanguage,
        set: setLanguage
    };

    document.addEventListener("DOMContentLoaded", () => {
        applyLanguage();
        const button = document.getElementById("floatingLangBtn");
        if (button) {
            button.addEventListener("click", () => setLanguage(language === "hi" ? "en" : "hi"));
        }
    });
})();
