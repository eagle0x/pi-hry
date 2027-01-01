/* Shared data loading, date grouping, content rendering and modal helpers. */
(function () {
    "use strict";

    const MONTH_NAMES_HI = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];
    const MONTH_NAMES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (character) => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
        })[character]);
    }

    function monthIndexFromPeriod(period) {
        const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(period || ""));
        if (!match) return null;
        return Number(match[1]) * 12 + Number(match[2]) - 1;
    }

    function periodFromArticle(article) {
        if (article?.period && monthIndexFromPeriod(article.period) !== null) return article.period;
        if (article?.date) {
            const date = new Date(article.date);
            if (!Number.isNaN(date.getTime())) return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        }
        if (article?.year && article?.month) {
            const monthNumber = Number(article.month);
            if (monthNumber >= 1 && monthNumber <= 12) return `${Number(article.year)}-${String(monthNumber).padStart(2, "0")}`;
        }

        /* Existing dataset convention: IDs 1–4 = June 2026, then four IDs per month. */
        const id = Number(article?.id);
        if (Number.isFinite(id) && id >= 1) {
            const monthOffset = Math.floor((id - 1) / 4);
            const date = new Date(2026, 5 + monthOffset, 1);
            return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        }

        const title = String(article?.title || "");
        const monthNames = {
            "जनवरी": 1, "फरवरी": 2, "मार्च": 3, "अप्रैल": 4, "मई": 5, "जून": 6,
            "जुलाई": 7, "अगस्त": 8, "सितंबर": 9, "अक्टूबर": 10, "नवंबर": 11, "दिसंबर": 12,
            "january": 1, "february": 2, "march": 3, "april": 4, "may": 5, "june": 6,
            "july": 7, "august": 8, "september": 9, "october": 10, "november": 11, "december": 12
        };
        const lowerTitle = title.toLowerCase();
        for (const [name, month] of Object.entries(monthNames)) {
            if (lowerTitle.includes(name.toLowerCase())) {
                const yearMatch = title.match(/20\d{2}/);
                if (yearMatch) return `${yearMatch[0]}-${String(month).padStart(2, "0")}`;
                const now = new Date();
                let year = now.getFullYear();
                if (month - (now.getMonth() + 1) > 2) year--;
                else if ((now.getMonth() + 1) - month > 9) year++;
                return `${year}-${String(month).padStart(2, "0")}`;
            }
        }
        return null;
    }

    function attachPeriod(article) {
        return { ...article, _period: periodFromArticle(article) };
    }

    async function fetchJSON(path) {
        const response = await fetch(path, { cache: "no-cache" });
        if (!response.ok) throw new Error(`Could not load ${path} (${response.status})`);
        return response.json();
    }

    
    async function loadArticles() {
        let manifest;
    
        try {
            manifest = await fetchJSON("articles/manifest.json");
        } catch (error) {
            console.warn("Article manifest not found; trying legacy content.json.", error);
            const legacy = await fetchJSON("articles/content.json");
            return (Array.isArray(legacy) ? legacy : []).map(attachPeriod);
        }
    
        const files = Array.isArray(manifest.files) ? manifest.files : [];
        if (!files.length) return [];
    
        const loaded = await Promise.all(files.map(async (entry) => {
            const file = typeof entry === "string"
                ? entry
                : (entry.file || entry.path);
    
            if (!file) return [];
    
            // Read the starting period from filenames such as:
            // 2026-12_2027-02.json
            const match = file.match(/(\d{4}-\d{2})_(\d{4}-\d{2})\.json$/i);
            const archiveStart = match ? match[1] : null;
    
            try {
                const items = await fetchJSON(`articles/${file.replace(/^\/+/, "")}`);
    
                if (!Array.isArray(items)) {
                    throw new Error(`${file} must contain a JSON array`);
                }
    
                return items.map((article) => ({
                    ...article,
                    _period: periodFromArticle(article) || archiveStart
                }));
    
            } catch (error) {
                console.error(`Failed to load article file: ${file}`, error);
                return [];
            }
        }));
    
        const byId = new Map();
        const noId = [];
    
        loaded.flat().forEach((article) => {
            if (article && article.id !== undefined && article.id !== null) {
                byId.set(String(article.id), article);
            } else {
                noId.push(article);
            }
        });
    
        return [...byId.values(), ...noId];
    }


    function isBiography(item) {
        return Boolean(item && (
            item.type === "biography" ||
            item.kind === "biography" ||
            item.contentType === "biography" ||
            item.category === "जीवनी"
        ));
    }

    function currentMonthIndex(date = new Date()) {
        return date.getFullYear() * 12 + date.getMonth();
    }

    function latestWindowStart(date = new Date()) {
        return currentMonthIndex(date) - 2;
    }

    function periodIndex(article) {
        return monthIndexFromPeriod(article?._period || periodFromArticle(article));
    }

    function sortNewestFirst(a, b) {
        const ai = periodIndex(a);
        const bi = periodIndex(b);
        if (ai !== null && bi !== null && ai !== bi) return bi - ai;
        return Number(b.id || 0) - Number(a.id || 0);
    }

    function isInLatestWindow(article, date = new Date()) {
        const index = periodIndex(article);
        return index !== null && index >= latestWindowStart(date) && index <= currentMonthIndex(date);
    }

    function isArchivedArticle(article, date = new Date()) {
        const index = periodIndex(article);
        return index !== null && index < latestWindowStart(date);
    }

    function isFutureArticle(article, date = new Date()) {
        const index = periodIndex(article);
        return index !== null && index > currentMonthIndex(date);
    }

    function monthLabel(period, language) {
        const index = monthIndexFromPeriod(period);
        if (index === null) return period || "";
        const month = ((index % 12) + 12) % 12;
        const year = Math.floor(index / 12);
        const name = language === "en" ? MONTH_NAMES_EN[month] : MONTH_NAMES_HI[month];
        return `${name} ${year}`;
    }

    function displayCategory(category) {
        if (category === "प्रेरक प्रसंग") return SiteLang.t("archiveOther");
        return category || SiteLang.t("content");
    }

    function safeRichHTML(raw) {
        const template = document.createElement("template");
        template.innerHTML = String(raw ?? "");
        const allowed = new Set(["P", "BR", "H2", "H3", "H4", "STRONG", "B", "EM", "I", "U", "UL", "OL", "LI", "BLOCKQUOTE", "A", "DIV", "SPAN"]);
        template.content.querySelectorAll("script,style,iframe,object,embed,form,button,input,video,audio").forEach((node) => node.remove());
        template.content.querySelectorAll("*").forEach((node) => {
            if (!allowed.has(node.tagName)) {
                node.replaceWith(...node.childNodes);
                return;
            }
            [...node.attributes].forEach((attribute) => {
                if (node.tagName === "A" && attribute.name.toLowerCase() === "href") {
                    const value = attribute.value.trim();
                    if (!/^(https?:|mailto:)/i.test(value)) node.removeAttribute(attribute.name);
                } else {
                    node.removeAttribute(attribute.name);
                }
            });
            if (node.tagName === "A" && node.getAttribute("href")) {
                node.setAttribute("target", "_blank");
                node.setAttribute("rel", "noopener noreferrer");
            }
        });
        return template.innerHTML;
    }

    function contentToHTML(content) {
        const lines = Array.isArray(content) ? content : String(content ?? "").split(/\n/);
        return lines.map((entry) => {
            const line = String(entry ?? "").trim();
            if (!line) return '<div class="content-space"></div>';
            if (/^https?:\/\/\S+$/i.test(line)) {
                const url = escapeHTML(line);
                return `<p class="content-line left-content"><a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a></p>`;
            }
            if (/<\/?(h[2-4]|p|strong|b|em|i|u|ul|ol|li|blockquote|a|div|span)\b/i.test(line)) {
                return `<div class="content-line">${safeRichHTML(line)}</div>`;
            }
            if (line === "भावार्थ :" || line === "भावार्थ:") {
                return `<p class="content-line bhaavarth-title">${escapeHTML(line)}</p>`;
            }
            if (line === "गीत सुनें:") return `<p class="content-line left-content">${escapeHTML(line)}</p>`;
            return `<p class="content-line">${escapeHTML(line)}</p>`;
        }).join("");
    }

    function openModal(modal, titleElement, bodyElement, title, bodyHTML) {
        titleElement.textContent = title || "";
        bodyElement.innerHTML = bodyHTML;
        modal.style.display = "block";
        document.body.style.overflow = "hidden";
        const close = modal.querySelector(".modal-close, #closeModal");
        if (close) close.focus();
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.style.display = "none";
        document.body.style.overflow = "";
    }

    function openArticle(article, modal, titleElement, bodyElement) {
        const category = displayCategory(article.category);
        const center = ["सुभाषित", "अमृत वचन", "गीत"].includes(article.category) ? "center-content" : "";
        const html = `
            <p class="modal-category">${escapeHTML(category)}</p>
            <div class="article-content ${center}">${contentToHTML(article.content)}</div>
        `;
        openModal(modal, titleElement, bodyElement, article.title, html);
    }

    async function openBiography(person, modal, titleElement, bodyElement) {
        let profile = person;
        if (person.file) {
            try {
                const biographyFile = String(person.file).replace(/^\/+/, "");
                if (biographyFile.split("/").some((part) => part === ".." || part === ".")) {
                    throw new Error("Invalid biography file path");
                }
                profile = await fetchJSON(`biographies/${biographyFile}`);
            } catch (error) {
                console.error(`Could not load biography file ${person.file}`, error);
                profile = person;
            }
        }

        const image = profile.image || person.image || "";
        const name = profile.name || person.name || "";
        const knownFor = Array.isArray(profile.knownFor) ? profile.knownFor : [];
        const details = [
            ["birth", profile.birth], ["birthPlace", profile.birthPlace], ["death", profile.death]
        ].filter((item) => item[1]);
        const detailHTML = details.length ? `
            <div class="bio-modal-facts">
                ${details.map(([key, value]) => `<div><strong>${escapeHTML(SiteLang.t(key))}:</strong> ${escapeHTML(value)}</div>`).join("")}
            </div>` : "";
        const contributionsHTML = knownFor.length ? `
            <h3>${escapeHTML(SiteLang.t("knownFor"))}</h3>
            <ul class="bio-list">${knownFor.map((item) => `<li>${escapeHTML(item)}</li>`).join("")}</ul>` : "";
        const quoteHTML = profile.quote ? `<blockquote class="bio-modal-quote">“${escapeHTML(profile.quote)}”</blockquote>` : "";
        const contentHTML = profile.content ? `<h3>${escapeHTML(SiteLang.t("lifeIntro"))}</h3><div class="bio-modal-paragraphs">${String(profile.content).split(/\n\s*\n/).filter(Boolean).map((part) => `<p>${escapeHTML(part.trim())}</p>`).join("")}</div>` : "";
        const messageHTML = profile.message ? `<h3>${escapeHTML(SiteLang.t("message"))}</h3><p class="bio-modal-message">${escapeHTML(profile.message)}</p>` : "";
        const html = `
            <div class="biography-modal">
                ${image ? `<img class="biography-modal-image" src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="lazy">` : ""}
                ${profile.description || person.description ? `<p class="bio-modal-description">${escapeHTML(profile.description || person.description)}</p>` : ""}
                ${detailHTML}
                ${quoteHTML}
                ${contributionsHTML}
                ${contentHTML}
                ${messageHTML}
            </div>
        `;
        openModal(modal, titleElement, bodyElement, name, html);
    }

    window.SakhaCore = {
        escapeHTML, loadArticles, isBiography, periodFromArticle, periodIndex,
        currentMonthIndex, latestWindowStart, isInLatestWindow, isArchivedArticle,
        isFutureArticle, sortNewestFirst, monthLabel, displayCategory,
        openArticle, openBiography, closeModal, contentToHTML
    };
})();
