// Interactive picker: every snippet is already in the page, we only choose which panel is visible.
// State lives in the URL hash ("#python/flask", "#generic") so a selection can be shared and bookmarked.
const $$ = (selector) => [...document.querySelectorAll(selector)]

const panels = $$("[data-panel]")
const keys = new Set(panels.map((panel) => panel.dataset.panel))

function select(key) {
	const lang = key.split("/")[0]
	const hasLibs = key.includes("/")

	for (const button of $$("[data-lang]")) setActive(button, button.dataset.lang === lang)
	for (const button of $$("[data-lib]")) setActive(button, button.dataset.lib === key)
	for (const group of $$("[data-libs]")) group.hidden = group.dataset.libs !== lang
	for (const panel of panels) panel.hidden = panel.dataset.panel !== key

	document.getElementById("libs").hidden = !hasLibs
	document.getElementById("hint").hidden = keys.has(key)
}

function setActive(button, active) {
	button.classList.toggle("btn-outline", !active)
	button.classList.toggle("theme-secondary", !active)
	button.classList.toggle("btn-solid", active)
	button.classList.toggle("theme-primary", active)
	button.setAttribute("aria-pressed", active)
}

function render() {
	const key = location.hash.slice(1)
	select(keys.has(key) ? key : "")
}

document.addEventListener("click", (event) => {
	const button = event.target.closest("[data-target], [data-lib]")
	if (button) location.hash = button.dataset.target ?? button.dataset.lib
})
window.addEventListener("hashchange", render)
render()

// Copy buttons are added here rather than in the markup, so they only exist when they can work.
// The button sits in a wrapper (not in the <pre>) so it stays put when a long snippet scrolls sideways.
for (const pre of $$("pre")) {
	const wrapper = document.createElement("div")
	wrapper.className = "code"
	const button = document.createElement("button")
	button.type = "button"
	button.className = "copy btn-outline theme-secondary"
	button.textContent = "Copy"
	pre.replaceWith(wrapper)
	wrapper.append(pre, button)
}

document.addEventListener("click", async (event) => {
	const button = event.target.closest(".copy")
	if (!button) return
	try {
		await navigator.clipboard.writeText(button.previousElementSibling.textContent)
		button.textContent = "Copied"
	} catch {
		button.textContent = "Failed"
	}
	setTimeout(() => (button.textContent = "Copy"), 1500)
})

// Domain input: only a plain hostname is accepted, and it is only ever written with textContent
const hostname = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/
const input = document.getElementById("domain")

input.addEventListener("input", () => {
	const domain = input.value.trim().toLowerCase()
	const valid = hostname.test(domain)
	input.classList.toggle("is-invalid", !valid)
	if (valid) for (const span of $$(".domain")) span.textContent = domain
})
