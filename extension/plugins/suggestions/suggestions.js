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

        selectFailed to load plugin "suggestions": TypeError: Failed to fetch dynamically imported module: chrome-extension://pjgnnpfcnpjfbakebpjgmfpnphcmoagp/suggestions/suggestions.js
Context
index.html?focus
Stack Trace
script.js:152 (loadPlugins)
1
2
3
4
5
6
7
8
9
10
11
12
13
14
15
16
17
18
19
20
21
22
23
24
25
26
27
28
29
30
31
32
33
34
35
36
37
38
39
40
41
42
43
44
45
46
47
48
49
50
51
52
53
54
55
56
57
58
59
60
61
62
63
64
65
66
67
68
69
70
71
72
73
74
75
76
77
78
79
80
81
82
83
84
85
86
87
88
89
90
91
92
93
94
95
96
97
98
99
100
101
102
103
104
105
106
107
108
109
110
111
112
113
114
115
116
117
118
119
120
121
122
123
124
125
126
127
128
129
130
131
132
133
134
135
136
137
138
139
140
141
142
143
144
145
146
147
148
149
150
151
152
153
154
155
156
157
158
159
160
161
162
163
164
const searchBox = document.getElementById("search");
const searchForm = document.getElementById("search-form");
const searchClear = document.getElementById("search-clear");

// to make plugin work on website
function getResourceURL(path) {
    if (
        typeof chrome !== "undefined" &&
        chrome.runtime &&
        typeof chrome.runtime.getURL === "function"
    ) {
        return chrome.runtime.getURL(path);
    }

    return new URL(path, document.baseURI).href;
}

// search

function normalizeUrl(value) {
    const candidate = value.trim();

    if (/^(https?:\/\/|ftp:\/\/)/i.test(candidate)) {
        return candidate;
    }

    if (
        /^(localhost|([\w-]+\.)+[a-z]{2,})(:\d+)?([/?#].*)?$/i.test(candidate) &&
        !/\s/.test(candidate)
    ) {
        return `https://${candidate}`;
    }

    return null;
}

function runSearch(raw) {
    const query = raw.trim();

    if (!query) return;

    const url = normalizeUrl(query);

    window.location.assign(
        url || `https://www.google.com/search?q=${encodeURIComponent(query)}`
    );
}

// event handlers

searchForm.addEventListener("submit", event => {
    event.preventDefault();
    runSearch(searchBox.value);
});

searchBox.addEventListener("input", () => {
    searchClear.hidden = !searchBox.value;
});

searchBox.addEventListener("keydown", event => {
    // A plugin (e.g. suggestions) may have already handled Escape
    if (event.key === "Escape" && !event.defaultPrevented) {
        searchBox.value = "";
        searchBox.dispatchEvent(new Event("input"));
    }
});

searchClear.addEventListener("click", () => {
    searchBox.value = "";
    searchBox.dispatchEvent(new Event("input"));
    searchBox.focus();
});

// Focus handling

document.addEventListener("keydown", event => {
    if (
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        document.activeElement === searchBox
    ) {
        return;
    }

    if (event.key === "/") {
        event.preventDefault();
        searchBox.focus();
    } else if (event.key.length === 1) {
        searchBox.focus();
    }
});

if (location.search !== "?focus") {
    location.search = "?focus";
} else {
    window.addEventListener("DOMContentLoaded", () => {
        searchBox.focus();
    });
}

// plugins

async function loadPlugins() {
    try {
        const response = await fetch(
            getResourceURL("plugins/plugins.conf")
        );

        if (!response.ok) {
            throw new Error(
                `Could not load plugins.conf: HTTP ${response.status}`
            );
        }

        const config = await response.text();

        const plugins = config
            .split(/\r?\n/)
            .map(line => line.trim())
            .filter(line => line && !line.startsWith("#"))
            .map(line => {
                const separator = line.indexOf("=");

                if (separator === -1) return null;

                return {
                    name: line.slice(0, separator).trim(),
                    entry: line.slice(separator + 1).trim()
                };
            })
            .filter(plugin =>
                plugin &&
                /^[a-zA-Z0-9_-]+$/.test(plugin.name) &&
                plugin.entry.endsWith(".js") &&
                !plugin.entry.startsWith("/") &&
                !plugin.entry.includes("..") &&
                !plugin.entry.includes(":")
            );

        for (const plugin of plugins) {
            try {
                const pluginUrl = getResourceURL(plugin.entry);
                const module = await import(pluginUrl);

                if (typeof module.init === "function") {
                    await module.init();
                }

                console.info(`Loaded plugin: ${plugin.name}`);
            } catch (error) {
                console.error(
                    `Failed to load plugin "${plugin.name}":`,
                    error
                );
            }
        }ed = (next + buttons.length) % buttons.length;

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