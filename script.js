/* Homepage logic: latest content cards, search, modal and statistics. */
(function () {
    "use strict";

    const latestContainer = document.getElementById("latestContainer");
    const searchInput = document.getElementById("searchInput");
    const modal = document.getElementById("articleModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalBody = document.getElementById("modalBody");
    const latestEmpty = document.getElementById("latestEmpty");
    const latestSection = document.getElementById("latestSection");

    let allArticles = [];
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
        const categoryClass = ({
            "सुभाषित": "subhashit",
            "अमृत वचन": "amrit",
            "गीत": "geet",
            "जीवनी": "prasang"
        })[article.category] || "";
        card.className = `card modern-card ${categoryClass}`;

        const top = document.createElement("div");
        top.className = "card-top";
        const badge = document.createElement("span");
        badge.className = `card-category ${categoryClass}`;
        badge.textContent = SakhaCore.displayCategory(article.category);
        top.appendChild(badge);

        const title = document.createElement("h3");
        title.className = "card-title";
        title.textContent = isBiography     ? (article.name || article.title || "")     : (article.title || article.name || "");

        const description = document.createElement("p");
        description.className = "card-desc";
        description.textContent = article.description || "";

        const footer = document.createElement("div");
        footer.className = "card-footer";
        footer.textContent = isBiography ? SiteLang.t("readBiography") : SiteLang.t("readMore");

        card.append(top, title, description, footer);
        // Biography entries stored in the monthly articles JSON are article
        // records (title/category/period/content), not people.json profiles.
        // Open them with the normal article renderer so their full content is
        // displayed correctly in both Latest Content and the Archive.
        return attachCardBehavior(card, () => {
            if (isBiography) {
                SakhaCore.openBiography(article, modal, modalTitle, modalBody);
            } else {
                SakhaCore.openArticle(article, modal, modalTitle, modalBody);
            }
        });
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


    function updateStats() {
        const set = (id, value) => {
            const element = document.getElementById(id);
            if (element) element.textContent = String(value);
        };
        set("totalArticles", allArticles.length);
        set("totalSubhashit", allArticles.filter((item) => item.category === "सुभाषित").length);
        set("totalSongs", allArticles.filter((item) => item.category === "गीत").length);
        set("totalQuotes", allArticles.filter((item) => item.category === "अमृत वचन").length);
        set("totalJiwani", allArticles.filter(SakhaCore.isBiography).length);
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
            // Show the newest three archive months based on the data itself,
            // not the visitor's current calendar date.
            const availablePeriods = allArticles
                .map((article) => SakhaCore.periodIndex(article))
                .filter((index) => index !== null && Number.isFinite(index));
            const newestPeriod = availablePeriods.length ? Math.max(...availablePeriods) : null;
            const firstVisiblePeriod = newestPeriod === null ? null : newestPeriod - 2;
            latestArticles = newestPeriod === null
                ? [...allArticles]
                : allArticles.filter((article) => {
                    const index = SakhaCore.periodIndex(article);
                    // Keep undated records visible rather than silently losing them.
                    return index === null || (index >= firstVisiblePeriod && index <= newestPeriod);
                });
            latestArticles.sort(SakhaCore.sortNewestFirst);
            const note = document.getElementById("latestPeriodNote");
            if (note) note.textContent = SiteLang.t("latestWindow");
            updateStats();
            renderArticles();
        } catch (error) {
            console.error("Homepage data loading failed", error);
            latestContainer.innerHTML = `<p class="archive-empty">${SakhaCore.escapeHTML(SiteLang.t("noResults"))}</p>`;
        }
        registerServiceWorker();
    }

    window.addEventListener("site-language-change", () => {
        renderArticles();
        updateStats();
        const note = document.getElementById("latestPeriodNote");
        if (note) note.textContent = SiteLang.t("latestWindow");
    });

    init();
})();
