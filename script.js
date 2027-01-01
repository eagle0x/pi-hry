/* Homepage logic: latest content cards, biography index cards, search, modal and statistics. */
(function () {
    "use strict";

    const latestContainer = document.getElementById("latestContainer");
    const peopleContainer = document.getElementById("peopleContainer");
    const searchInput = document.getElementById("searchInput");
    const modal = document.getElementById("articleModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalBody = document.getElementById("modalBody");
    const latestEmpty = document.getElementById("latestEmpty");
    const peopleEmpty = document.getElementById("peopleEmpty");
    const latestSection = document.getElementById("latestSection");
    const biographySection = document.getElementById("jiwaniSection");

    let allArticles = [];
    let allPeople = [];
    let latestArticles = [];
    let activeCategory = "सभी";
    let searchTerm = "";

    function textMatches(value, query) {
        return String(value ?? "").toLocaleLowerCase().includes(query);
    }

    function articleMatches(article, query) {
        const body = Array.isArray(article.content) ? article.content : [article.content];
        const haystack = [article.title, article.name, article.description, article.category,
            article.keywords, ...body].join(" ");
        return textMatches(haystack, query);
    }

    function personMatches(person, query) {
        return textMatches(`${person.name || ""} ${person.description || ""} ${person.keywords || ""}`, query);
    }

    function attachCardBehavior(card, open) {
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        card.addEventListener("click", open);
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                open();
            }
        });
        return card;
    }

    /* The latest-content card layout is shared by ordinary articles and biographies. */
    function createArticleCard(article) {
        const isBiography = SakhaCore.isBiography(article);
        const card = document.createElement("article");
        const categoryClass = ({ "सुभाषित": "subhashit", "अमृत वचन": "amrit", "गीत": "geet" })[article.category] || "";
        card.className = `card modern-card ${categoryClass}`;

        const top = document.createElement("div");
        top.className = "card-top";
        const badge = document.createElement("span");
        badge.className = `card-category ${categoryClass}`;
        badge.textContent = SakhaCore.displayCategory(article.category);
        top.appendChild(badge);

        const title = document.createElement("h3");
        title.className = "card-title";
        title.textContent = article.title || article.name || "";

        const description = document.createElement("p");
        description.className = "card-desc";
        description.textContent = article.description || "";

        const footer = document.createElement("div");
        footer.className = "card-footer";
        footer.textContent = isBiography ? SiteLang.t("readBiography") : SiteLang.t("readMore");

        card.append(top, title, description, footer);
        return attachCardBehavior(card, () => {
            if (isBiography) {
                SakhaCore.openBiography(article, modal, modalTitle, modalBody);
            } else {
                SakhaCore.openArticle(article, modal, modalTitle, modalBody);
            }
        });
    }

    /* This is the existing, separate महापुरुषों की जीवनी presentation. */
    function createBiographyCard(person) {
        const card = document.createElement("article");
        card.className = "card bio-text-card";
        const body = document.createElement("div");
        body.className = "card-body";
        const title = document.createElement("h3");
        title.textContent = person.name || person.title || "";
        const description = document.createElement("p");
        description.textContent = person.description || "";
        const link = document.createElement("div");
        link.className = "bio-card-link";
        link.textContent = SiteLang.t("readBiography");
        body.append(title, description, link);
        card.appendChild(body);
        return attachCardBehavior(card, () => SakhaCore.openBiography(person, modal, modalTitle, modalBody));
    }

    function renderArticles() {
        latestContainer.innerHTML = "";
        let visible = latestArticles.filter((article) => article.category !== "प्रेरक प्रसंग");

        if (activeCategory !== "सभी") {
            visible = visible.filter((article) => article.category === activeCategory);
        }
        if (searchTerm) visible = visible.filter((article) => articleMatches(article, searchTerm));

        visible.sort(SakhaCore.sortNewestFirst)
            .forEach((article) => latestContainer.appendChild(createArticleCard(article)));

        latestEmpty.hidden = visible.length !== 0;
        latestEmpty.textContent = searchTerm ? SiteLang.t("noResults") : SiteLang.t("archiveEmpty");
        latestSection.hidden = false;
    }

    function renderPeople() {
        peopleContainer.innerHTML = "";
        const visible = allPeople.filter((person) => !searchTerm || personMatches(person, searchTerm));
        visible.forEach((person) => peopleContainer.appendChild(createBiographyCard(person)));
        peopleEmpty.hidden = visible.length !== 0;
        peopleEmpty.textContent = searchTerm ? SiteLang.t("noResults") : SiteLang.t("biographyUnavailable");
        biographySection.hidden = activeCategory !== "सभी" && activeCategory !== "जीवनी" && !searchTerm;
    }

    function updateStats() {
        const set = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.textContent = String(value);
        };
        set("totalArticles", allArticles.length);
        set("totalSubhashit", allArticles.filter((item) => item.category === "सुभाषित").length);
        set("totalSongs", allArticles.filter((item) => item.category === "गीत").length);
        set("totalQuotes", allArticles.filter((item) => item.category === "अमृत वचन").length);
        set("totalJiwani", allPeople.length);
    }

    function setActiveChip(category) {
        document.querySelectorAll("#homeCategoryChips .chip").forEach((chip) => {
            chip.classList.toggle("active", chip.dataset.category === category);
        });
    }

    function setupCategoryChips() {
        document.querySelectorAll("#homeCategoryChips .chip").forEach((chip) => {
            chip.addEventListener("click", () => {
                activeCategory = chip.dataset.category || "सभी";
                setActiveChip(activeCategory);
                renderArticles();
                renderPeople();
                if (activeCategory !== "सभी") {
                    latestSection.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            });
        });
    }

    function setupModal() {
        const closeButton = document.getElementById("closeModal");
        if (closeButton) closeButton.addEventListener("click", () => SakhaCore.closeModal(modal));
        modal.addEventListener("click", (event) => {
            if (event.target === modal) SakhaCore.closeModal(modal);
        });
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && modal.style.display === "block") SakhaCore.closeModal(modal);
        });
    }

    function setupThemeAndMenu() {
        if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");
        const themeButton = document.getElementById("themeBtn");
        if (themeButton) {
            themeButton.addEventListener("click", () => {
                document.body.classList.toggle("dark");
                localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
            });
        }
        const menuButton = document.getElementById("menuBtn");
        const navLinks = document.getElementById("navLinks");
        if (menuButton && navLinks) menuButton.addEventListener("click", () => navLinks.classList.toggle("show"));
    }

    function setupSearch() {
        searchInput.addEventListener("input", () => {
            searchTerm = searchInput.value.trim().toLocaleLowerCase();
            if (searchTerm) {
                activeCategory = "सभी";
                setActiveChip("सभी");
            }
            renderArticles();
            renderPeople();
        });
    }

    function loadFooter() {
        fetch("footer.html")
            .then((response) => response.ok ? response.text() : "")
            .then((html) => {
                const target = document.getElementById("footer-container");
                if (target && html) {
                    target.innerHTML = html;
                    SiteLang.apply(target);
                }
            })
            .catch((error) => console.warn("Footer could not be loaded", error));
    }

    function registerServiceWorker() {
        if (!("serviceWorker" in navigator)) return;
        if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
        navigator.serviceWorker.register("./sw.js")
            .then((registration) => registration.update())
            .catch((error) => console.warn("Service worker registration failed", error));
    }

    function randomQuote() {
        const quotes = [
            ["उठो, जागो और लक्ष्य प्राप्ति तक मत रुको।", "- स्वामी विवेकानंद"],
            ["स्वयं को कमजोर समझना सबसे बड़ा पाप है।", "- स्वामी विवेकानंद"],
            ["एक विचार लो, उसी विचार को अपना जीवन बना लो।", "- स्वामी विवेकानंद"],
            ["राष्ट्र सर्वोपरि है।", ""],
            ["चरित्र ही मनुष्य की सबसे बड़ी शक्ति है।", ""]
        ];
        const selected = quotes[Math.floor(Math.random() * quotes.length)];
        document.getElementById("dailyQuote").textContent = selected[0];
        document.getElementById("dailyQuoteAuthor").textContent = selected[1];
    }

    async function init() {
        setupThemeAndMenu();
        setupModal();
        setupCategoryChips();
        setupSearch();
        loadFooter();
        randomQuote();

        try {
            allArticles = await SakhaCore.loadArticles();
            allPeople = allArticles.filter(SakhaCore.isBiography);
            // Always show the 3 newest entries by their archive dates,
            // regardless of the current date.
            latestArticles = [...allArticles]
                .sort(SakhaCore.sortNewestFirst)
                .slice(0, 3);
            const note = document.getElementById("latestPeriodNote");
            if (note) note.textContent = SiteLang.t("latestWindow");
            updateStats();
            renderArticles();
            renderPeople();
        } catch (error) {
            console.error("Homepage data loading failed", error);
            latestContainer.innerHTML = `<p class="archive-empty">${SakhaCore.escapeHTML(SiteLang.t("noResults"))}</p>`;
        }
        registerServiceWorker();
    }

    window.addEventListener("site-language-change", () => {
        renderArticles();
        renderPeople();
        updateStats();
        const note = document.getElementById("latestPeriodNote");
        if (note) note.textContent = SiteLang.t("latestWindow");
    });

    init();
})();
