const root = document.documentElement
const toggle = document.getElementById("theme-toggle")

function applyTheme(theme) {
	root.setAttribute("data-bs-theme", theme)
	toggle.textContent = theme === "dark" ? "☀️ Light" : "🌙 Dark"
	toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme")
	localStorage.setItem("theme", theme)
}

function preferredTheme() {
	return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

toggle.addEventListener("click", () => {
	applyTheme(root.getAttribute("data-bs-theme") === "dark" ? "light" : "dark")
})

applyTheme(localStorage.getItem("theme") || preferredTheme())
