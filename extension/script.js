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
        }
    } catch (error) {
        console.error("Plugin loader failed:", error);
    }
}

loadPlugins();
