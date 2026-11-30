const MAX_ITEMS = 8;
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 150;
const ENDPOINT = "https://suggestqueries.google.com/complete/search?client=firefox&q=";

export function init() {
    const searchBox = document.getElementById("search");
    const searchForm = document.getElementById("search-form");
    const suggestionBox = document.getElementById("suggestions");
    const searchClear = document.getElementById("search-clear");

    if (!searchBox || !searchForm || !suggestionBox) {
        console.error("Suggestions plugin: required elements not found");
        return;
    }

    let items = [];
    let selected = -1;
    let requestId = 0;
    let timer = null;

    function hide() {
        suggestionBox.hidden = true;
        searchBox.setAttribute("aria-expanded", "false");
        searchBox.removeAttribute("aria-activedescendant");
        selected = -1;
    }

    function show(list) {
        items = list.slice(0, MAX_ITEMS);
        selected = -1;
        suggestionBox.replaceChildren();

        if (!items.length) {
            hide();
            return;
        }

        items.forEach((text, index) => {
            const button = document.createElement("button");
            button.className = "suggestion";
            button.type = "button";
            button.id = `suggestion-${index}`;
            button.setAttribute("role", "option");
            button.setAttribute("aria-selected", "false");

            const icon = document.createElement("span");
            icon.className = "suggestion-icon";
            icon.textContent = "⌕";

            const label = document.createElement("span");
            label.className = "suggestion-text";
            label.textContent = text;

            button.append(icon, label);

            // keep focus in the search box
            button.addEventListener("pointerdown", event => {
                event.preventDefault();
            });

            button.addEventListener("click", () => {
                searchBox.value = text;
                searchForm.requestSubmit();
            });

            suggestionBox.append(button);
        });

        suggestionBox.hidden = false;
        searchBox.setAttribute("aria-expanded", "true");
    }

    async function load(query, id) {
        try {
            const response = await fetch(ENDPOINT + encodeURIComponent(query));

            if (!response.ok) return;

            const data = await response.json();

            if (id !== requestId || document.activeElement !== searchBox) {
                return;
            }

            show(Array.isArray(data[1]) ? data[1] : []);
        } catch {
            // Search suggestions are optional.
        }
    }

    function update() {
        clearTimeout(timer);

        const query = searchBox.value.trim();
        const id = ++requestId;

        if (query.length < MIN_QUERY_LENGTH || /^https?:\/\//i.test(query)) {
            hide();
            return;
        }

        timer = setTimeout(() => load(query, id), DEBOUNCE_MS);
    }

    function select(next) {
        const buttons = [...suggestionBox.querySelectorAll(".suggestion")];

        if (!buttons.length) return;

        selected = (next + buttons.length) % buttons.length;

        buttons.forEach((button, index) => {
            button.setAttribute("aria-selected", String(index === selected));
            button.classList.toggle("selected", index === selected);
        });

        searchBox.setAttribute("aria-activedescendant", buttons[selected].id);
        searchBox.value = items[selected];

        if (searchClear) searchClear.hidden = !searchBox.value;
    }

    // Capture phase so this runs before the core's keydown handler
    searchBox.addEventListener("keydown", event => {
        if (suggestionBox.hidden) return;

        if (event.key === "ArrowDown") {
            event.preventDefault();
            select(selected + 1);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            select(selected <= 0 ? items.length - 1 : selected - 1);
        } else if (event.key === "Escape") {
            event.preventDefault(); // tells the core we handled it
            hide();
        } else if (event.key === "Tab") {
            hide();
        }
    }, true);

    searchBox.addEventListener("input", update);
    searchForm.addEventListener("submit", hide);

    document.addEventListener("pointerdown", event => {
        if (!event.target.closest(".search-wrap")) hide();
    });
}
