/* Archive page: older monthly content and the full biography collection. */
(function () {
    "use strict";

    const contentContainer = document.getElementById("archiveContentContainer");
    const peopleContainer = document.getElementById("archivePeopleContainer");
    const searchInput = document.getElementById("archiveSearch");
    const yearFilter = document.getElementById("archiveYearFilter");
    const contentPanel = document.getElementById("archiveContentPanel");
    const biographyPanel = document.getElementById("archiveBiographyPanel");
    const modal = document.getElementById("articleModal");
    const modalTitle = document.getElementById("modalTitle");
    const modalBody = document.getElementById("modalBody");

    let allArticles = [];
    let archivedArticles = [];
    let people = [];
    let activeTab = "content";
    let activeCategory = "सभी";
    let searchTerm = "";
    let selectedYear = "all";

    function articleMatches(article, query) {
        const content = Array.isArray(article.content) ? article.content.join(" ") : article.content;
        return [article.title, article.description, article.category, article.keywords, content]
            .join(" ").toLocaleLowerCase().includes(query);
    }

    function personMatches(person, query) {
        return `${person.name || ""} ${person.description || ""}`.toLocaleLowerCase().includes(query);
    }

    function createArticleCard(article) {
        const card = document.createElement("article");
        const cssClass = ({ "सुभाषित": "subhashit", "अमृत वचन": "amrit", "गीत": "geet" })[article.category] || "";
        card.className = `card modern-card ${cssClass}`;
        const top = document.createElement("div");
        top.className = "card-top";
        const category = document.createElement("span");
        category.className = `card-category ${cssClass}`;
        category.textContent = SakhaCore.displayCategory(article.category);
        top.appendChild(category);
        const title = document.createElement("h3");
        title.className = "card-title";
        title.textContent = article.title || "";
        const description = document.createElement("p");
        description.className = "card-desc";
        description.textContent = article.description || "";
        const footer = document.createElement("div");
        footer.className = "card-footer";
        footer.textContent = SiteLang.t("readMore");
        card.append(top, title, description, footer);
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        const open = () => SakhaCore.openArticle(article, modal, modalTitle, modalBody);
        card.addEventListener("click", open);
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
        });
        return card;
    }

    function createPersonCard(person) {
        const card = document.createElement("article");
        card.className = "card bio-text-card";
        const body = document.createElement("div");
        body.className = "card-body";
        const title = document.createElement("h3");
        title.textContent = person.name || "";
        const description = document.createElement("p");
        description.textContent = person.description || "";
        const link = document.createElement("div");
        link.className = "bio-card-link";
        link.textContent = SiteLang.t("readBiography");
        body.append(title, description, link);
        card.appendChild(body);
        card.tabIndex = 0;
        card.setAttribute("role", "button");
        const open = () => SakhaCore.openBiography(person, modal, modalTitle, modalBody);
        card.addEventListener("click", open);
        card.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
        });
        return card;
    }

    function populateYearFilter(items) {
        const years = [...new Set(items.map((item) => {
            const period = item._period || "";
            return /^\d{4}-\d{2}$/.test(period) ? period.slice(0, 4) : null;
        }).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
        yearFilter.innerHTML = `<option value="all">${SiteLang.get() === "en" ? "All years" : "सभी वर्ष"}</option>`;
        years.forEach((year) => {
            const option = document.createElement("option");
            option.value = year;
            option.textContent = year;
            yearFilter.appendChild(option);
        });
        yearFilter.value = years.includes(selectedYear) ? selectedYear : "all";
        if (yearFilter.value === "all") selectedYear = "all";
    }

    function renderContent() {
        contentContainer.innerHTML = "";
        let filtered = archivedArticles.filter((article) => {
            const categoryOk = activeCategory === "सभी" || article.category === activeCategory;
            const yearOk = selectedYear === "all" || (article._period || "").startsWith(`${selectedYear}-`);
            const searchOk = !searchTerm || articleMatches(article, searchTerm);
            return categoryOk && yearOk && searchOk;
        });
        filtered.sort(SakhaCore.sortNewestFirst);

        const groups = new Map();
        filtered.forEach((article) => {
            const key = article._period || "अन्य";
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(article);
        });

        [...groups.entries()].sort((a, b) => {
            if (a[0] === "अन्य") return 1;
            if (b[0] === "अन्य") return -1;
            return (SakhaCore.periodIndex({ _period: b[0] }) || 0) - (SakhaCore.periodIndex({ _period: a[0] }) || 0);
        }).forEach(([period, items]) => {
            const section = document.createElement("section");
            section.className = "archive-month-section";
            const heading = document.createElement("div");
            heading.className = "archive-month-heading";
            const h2 = document.createElement("h2");
            h2.textContent = period === "अन्य" ? (SiteLang.get() === "en" ? "Other" : "अन्य") : SakhaCore.monthLabel(period, SiteLang.get());
            const count = document.createElement("span");
            count.textContent = `${items.length} ${SiteLang.t("monthItems")}`;
            heading.append(h2, count);
            const grid = document.createElement("div");
            grid.className = "card-grid";
            items.forEach((article) => grid.appendChild(createArticleCard(article)));
            section.append(heading, grid);
            contentContainer.appendChild(section);
        });

        document.getElementById("archiveContentEmpty").hidden = filtered.length !== 0;
        document.getElementById("archiveContentEmpty").textContent = SiteLang.t("archiveEmpty");
        document.getElementById("archiveContentSummary").textContent = `${SiteLang.t("collectionCount")}: ${filtered.length}`;
    }

    function renderPeople() {
        peopleContainer.innerHTML = "";
        const visible = people.filter((person) => !searchTerm || personMatches(person, searchTerm));
        visible.forEach((person) => peopleContainer.appendChild(createPersonCard(person)));
        document.getElementById("archivePeopleEmpty").hidden = visible.length !== 0;
        document.getElementById("archivePeopleEmpty").textContent = SiteLang.t("noResults");
    }

    function setTab(tab) {
        activeTab = tab;
        const isContent = tab === "content";
        contentPanel.hidden = !isContent;
        biographyPanel.hidden = isContent;
        document.getElementById("contentTab").classList.toggle("active", isContent);
        document.getElementById("biographyTab").classList.toggle("active", !isContent);
        document.getElementById("contentTab").setAttribute("aria-selected", String(isContent));
        document.getElementById("biographyTab").setAttribute("aria-selected", String(!isContent));
        yearFilter.hidden = !isContent;
        document.getElementById("archiveCategoryChips").hidden = !isContent;
        renderContent();
        renderPeople();
    }

    function setupUI() {
        document.getElementById("contentTab").addEventListener("click", () => setTab("content"));
        document.getElementById("biographyTab").addEventListener("click", () => setTab("biography"));
        searchInput.addEventListener("input", () => {
            searchTerm = searchInput.value.trim().toLocaleLowerCase();
            renderContent();
            renderPeople();
        });
        yearFilter.addEventListener("change", () => {
            selectedYear = yearFilter.value;
            renderContent();
        });
        document.querySelectorAll("#archiveCategoryChips .chip").forEach((chip) => {
            chip.addEventListener("click", () => {
                activeCategory = chip.dataset.category || "सभी";
                document.querySelectorAll("#archiveCategoryChips .chip").forEach((item) => item.classList.toggle("active", item === chip));
                renderContent();
            });
        });

        const closeButton = document.getElementById("closeModal");
        closeButton.addEventListener("click", () => SakhaCore.closeModal(modal));
        modal.addEventListener("click", (event) => { if (event.target === modal) SakhaCore.closeModal(modal); });
        document.addEventListener("keydown", (event) => { if (event.key === "Escape" && modal.style.display === "block") SakhaCore.closeModal(modal); });

        if (localStorage.getItem("theme") === "dark") document.body.classList.add("dark");
        document.getElementById("themeBtn").addEventListener("click", () => {
            document.body.classList.toggle("dark");
            localStorage.setItem("theme", document.body.classList.contains("dark") ? "dark" : "light");
        });
        const menuButton = document.getElementById("menuBtn");
        const navLinks = document.getElementById("navLinks");
        menuButton.addEventListener("click", () => navLinks.classList.toggle("show"));
    }

    function loadFooter() {
        fetch("footer.html").then((response) => response.ok ? response.text() : "").then((html) => {
            const target = document.getElementById("footer-container");
            if (target && html) { target.innerHTML = html; SiteLang.apply(target); }
        }).catch((error) => console.warn("Footer could not be loaded", error));
    }

    async function init() {
        setupUI();
        loadFooter();
        try {
            [allArticles, people] = await Promise.all([SakhaCore.loadArticles(), SakhaCore.loadPeople()]);
            archivedArticles = allArticles.filter((article) => SakhaCore.isArchivedArticle(article));
            archivedArticles.sort(SakhaCore.sortNewestFirst);
            populateYearFilter(archivedArticles);
            renderContent();
            renderPeople();
        } catch (error) {
            console.error("Archive loading failed", error);
            document.getElementById("archiveContentEmpty").hidden = false;
            document.getElementById("archiveContentEmpty").textContent = SiteLang.t("noResults");
        }
        if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
            navigator.serviceWorker.register("./sw.js").catch((error) => console.warn("Service worker registration failed", error));
        }
    }

    window.addEventListener("site-language-change", () => {
        populateYearFilter(archivedArticles);
        renderContent();
        renderPeople();
    });
    init();
})();
