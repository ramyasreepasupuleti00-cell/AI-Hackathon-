const API = {
  hackathons: "/api/hackathons",
  recommendations: "/api/recommendations",
  ideas: "/api/ideas",
  assistant: "/api/assistant",
};

const STORAGE_KEY = "launchpad.deadlines.v1";
const TITLES = {
  overview: "Overview",
  hackathons: "Explore hackathons",
  ideas: "Project ideas",
  assistant: "Ask the assistant",
  resources: "Learning resources",
  deadlines: "My deadlines",
};

const RESOURCES = [
  {
    title: "Your first hackathon: a friendly guide",
    category: "Getting started",
    icon: "✦",
    description: "A lightweight checklist for choosing an event, finding teammates, and getting ready to build.",
    url: "https://github.com/readme/guides/first-open-source-contribution",
    link: "Explore the getting-started guide",
  },
  {
    title: "Flask Quickstart",
    category: "Build",
    icon: "⌘",
    description: "Learn the essentials of routing, templates, and request handling from the official Flask docs.",
    url: "https://flask.palletsprojects.com/en/stable/quickstart/",
    link: "Read the Flask documentation",
  },
  {
    title: "Learn web development",
    category: "Build",
    icon: "⌘",
    description: "A guided path through HTML, CSS, JavaScript, and the fundamentals of the web.",
    url: "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    link: "Open the MDN learning path",
  },
  {
    title: "GitHub Skills",
    category: "Build",
    icon: "⌘",
    description: "Practice collaboration and version control with short, hands-on interactive courses.",
    url: "https://skills.github.com/",
    link: "Try a GitHub Skills course",
  },
  {
    title: "Make a clear product demo",
    category: "Present",
    icon: "◉",
    description: "Keep your story focused: show the problem, the working flow, and why your solution matters.",
    url: "https://www.atlassian.com/team-playbook/plays/elevator-pitch",
    link: "See the pitch exercise",
  },
  {
    title: "Present your project clearly",
    category: "Present",
    icon: "◉",
    description: "Use a simple narrative and practice explaining your project to someone outside your team.",
    url: "https://www.toastmasters.org/resources/public-speaking-tips",
    link: "Browse speaking tips",
  },
];

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Something went wrong. Please try again.");
  return payload;
}

function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

function getDaysLeft(deadline) {
  const target = new Date(`${deadline}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((target - today) / 86400000);
}

function deadlineText(days) {
  if (days < 0) return "Deadline passed";
  if (days === 0) return "Due today";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

function readDeadlines() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) throw new Error("Saved deadlines are not in the expected format.");
    return stored.filter((item) =>
      item && typeof item.id === "string" && typeof item.name === "string" &&
      typeof item.deadline === "string" && typeof item.category === "string"
    );
  } catch (error) {
    showToast("Could not read saved deadlines from this browser.");
    console.error("Could not load saved deadlines:", error);
    return [];
  }
}

function writeDeadlines(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    renderDeadlines();
    return true;
  } catch (error) {
    showToast("Could not save deadlines. Check your browser storage settings.");
    console.error("Could not save deadlines:", error);
    return false;
  }
}

function saveDeadline(event) {
  const deadlines = readDeadlines();
  if (deadlines.some((item) => item.id === event.id)) {
    showToast("This deadline is already on your list.");
    return;
  }
  deadlines.push({
    id: event.id,
    name: event.name,
    deadline: event.deadline,
    category: event.category,
    organizer: event.organizer,
  });
  if (writeDeadlines(deadlines)) showToast("Deadline saved to My deadlines.");
}

function iconText(value) {
  return (value || "H").replace(/[^a-z0-9]/gi, "").slice(0, 1).toUpperCase() || "H";
}

function createEventCard(event) {
  const card = node("article", "event-card");
  const top = node("div", "event-card-top");
  top.append(node("div", "event-logo", iconText(event.name)));
  if (Number.isFinite(event.score)) {
    top.append(node("span", "tag", `${event.score}% match`));
  } else {
    top.append(node("span", "tag", event.category));
  }
  card.append(top);
  if (Array.isArray(event.reasons) && event.reasons.length) {
    card.append(node("p", "match-reasons", event.reasons.join(" · ")));
  }
  card.append(node("h3", "", event.name));
  card.append(node("p", "organizer", event.organizer));

  const meta = node("div", "event-meta");
  const deadline = node("span");
  deadline.append(node("span", "", "◷"), document.createTextNode(` ${formatDate(event.deadline, { month: "short", day: "numeric" })}`));
  const format = node("span");
  format.append(node("span", "", "⌖"), document.createTextNode(` ${event.format}`));
  meta.append(deadline, format);
  card.append(meta);

  const footer = node("div", "card-footer");
  const days = Number.isFinite(event.days_left) ? event.days_left : getDaysLeft(event.deadline);
  const deadlineLabel = node("span", "deadline-label");
  deadlineLabel.append(node("strong", "", deadlineText(days)));
  footer.append(deadlineLabel);
  const actions = node("div");
  const details = node("button", "card-action", "Details");
  details.type = "button";
  details.addEventListener("click", () => openEventDetails(event));
  const save = node("button", "card-action", "Save date +");
  save.type = "button";
  save.addEventListener("click", () => saveDeadline(event));
  actions.append(details, save);
  footer.append(actions);
  card.append(footer);
  return card;
}

function renderEvents(container, events, emptyMessage) {
  container.replaceChildren();
  if (!events.length) {
    container.append(node("div", "empty-state", emptyMessage));
    return;
  }
  events.forEach((event) => container.append(createEventCard(event)));
}

async function loadFeatured(query = "") {
  const featured = $("#featured-events");
  featured.replaceChildren(node("div", "loading-state", "Finding opportunities..."));
  try {
    const interests = query.split(/[,\s]+/).filter(Boolean).slice(0, 12);
    const response = await requestJson(API.recommendations, {
      method: "POST",
      body: JSON.stringify({
        interests,
        experience: "student",
        algorithm: $("#recommendation-algorithm").value,
      }),
    });
    renderEvents(featured, response.items.slice(0, 3), "No matching opportunities yet. Try another topic.");
  } catch (error) {
    featured.replaceChildren(node("div", "empty-state", "Could not load recommendations. Please refresh to try again."));
    console.error("Could not load recommendations:", error);
  }
}

async function loadHackathons() {
  const container = $("#all-events");
  const params = new URLSearchParams();
  const query = $("#event-search").value.trim();
  const category = $("#category-filter").value;
  const format = $("#format-filter").value;
  if (query) params.set("q", query);
  if (category !== "all") params.set("category", category);
  if (format !== "all") params.set("format", format);
  container.replaceChildren(node("div", "loading-state", "Loading opportunities..."));

  try {
    const response = await requestJson(`${API.hackathons}?${params.toString()}`);
    $("#event-result-count").textContent = `${response.total} ${response.total === 1 ? "opportunity" : "opportunities"} found`;
    renderEvents(container, response.items, "No opportunities match those filters. Try a broader search.");
    populateCategories(response.categories || response.items.map((event) => event.category));
  } catch (error) {
    $("#event-result-count").textContent = "Could not load opportunities";
    container.replaceChildren(node("div", "empty-state", "Could not load hackathons. Please try again."));
    console.error("Could not load hackathons:", error);
  }
}

function populateCategories(categories) {
  const select = $("#category-filter");
  const selected = select.value;
  select.replaceChildren(new Option("All topics", "all"));
  categories.forEach((category) => select.add(new Option(category, category.toLowerCase())));
  if ([...select.options].some((option) => option.value === selected)) select.value = selected;
}

function openEventDetails(event) {
  const dialog = $("#event-dialog");
  const content = $("#event-dialog-content");
  content.replaceChildren();
  const heading = node("div", "dialog-heading");
  heading.append(node("div", "event-logo", iconText(event.name)));
  const title = node("div");
  title.append(node("h2", "", event.name), node("p", "dialog-organizer", event.organizer));
  heading.append(title);
  content.append(heading);
  content.append(node("p", "dialog-description", event.description));

  const details = node("div", "detail-list");
  const rows = [
    ["Application deadline", formatDate(event.deadline)],
    ["Event begins", formatDate(event.start)],
    ["Format", event.format],
    ["Topic", event.category],
    ["Who can join", event.eligibility],
    ["Awards", event.prize],
    ["Experience level", event.level],
  ];
  rows.forEach(([label, value]) => {
    const row = node("div", "detail-row");
    row.append(node("span", "", label), node("strong", "", value));
    details.append(row);
  });
  content.append(details);
  const save = node("button", "button button-dark dialog-action", "Save deadline");
  save.type = "button";
  save.addEventListener("click", () => {
    saveDeadline(event);
    dialog.close();
  });
  content.append(save);
  if (typeof dialog.showModal === "function") dialog.showModal();
  else showToast("Event details are available in the listing.");
}

function renderResources(filter = "All") {
  const grid = $("#resource-grid");
  grid.replaceChildren();
  const resources = RESOURCES.filter((resource) => filter === "All" || resource.category === filter);
  resources.forEach((resource) => {
    const card = node("article", "resource-card");
    card.append(node("div", "resource-card-icon", resource.icon));
    card.append(node("span", "tag", resource.category));
    card.append(node("h3", "", resource.title));
    card.append(node("p", "", resource.description));
    const link = node("a", "resource-link", `${resource.link} →`);
    link.href = resource.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    card.append(link);
    grid.append(card);
  });
}

function renderDeadlines() {
  const deadlines = readDeadlines().sort((a, b) => a.deadline.localeCompare(b.deadline));
  const list = $("#deadline-list");
  const empty = $("#deadline-empty");
  const summary = $("#deadline-summary");
  $("#deadline-count").textContent = `${deadlines.length}`;
  list.replaceChildren();
  summary.replaceChildren();

  const summaryIcon = node("div", "summary-icon", "◷");
  const summaryCopy = node("div", "summary-copy");
  summaryCopy.append(
    node("strong", "", `${deadlines.length} ${deadlines.length === 1 ? "saved deadline" : "saved deadlines"}`),
    node("span", "", deadlines.length ? "Your saved application dates, sorted by soonest." : "Save an event deadline to keep it close.")
  );
  summary.append(summaryIcon, summaryCopy);

  empty.classList.toggle("visible", deadlines.length === 0);
  deadlines.forEach((item) => {
    const date = new Date(`${item.deadline}T12:00:00`);
    const card = node("article", "deadline-item");
    const dateBlock = node("div", "deadline-date");
    dateBlock.append(node("strong", "", Number.isNaN(date.getTime()) ? "—" : `${date.getDate()}`));
    dateBlock.append(node("span", "", Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(undefined, { month: "short" }).format(date)));
    const info = node("div", "deadline-info");
    info.append(node("strong", "", item.name));
    info.append(node("span", "", `${item.organizer || item.category} · ${formatDate(item.deadline)}`));
    const countdown = node("span", "deadline-countdown", deadlineText(getDaysLeft(item.deadline)));
    const remove = node("button", "remove-deadline", "×");
    remove.type = "button";
    remove.setAttribute("aria-label", `Remove ${item.name} deadline`);
    remove.addEventListener("click", () => {
      if (writeDeadlines(readDeadlines().filter((saved) => saved.id !== item.id))) {
        showToast("Deadline removed.");
      }
    });
    card.append(dateBlock, info, countdown, remove);
    list.append(card);
  });
}

function navigate(page) {
  if (!TITLES[page]) return;
  $$(".page-section").forEach((section) => section.classList.toggle("active", section.id === `page-${page}`));
  $$(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.pageLink === page));
  $("#page-title").textContent = TITLES[page];
  $("#sidebar").classList.remove("open");
  if (page === "deadlines") renderDeadlines();
  if (page === "hackathons") loadHackathons();
}

function appendMessage(role, text) {
  const isUser = role === "user";
  const message = node("div", `message ${isUser ? "user-message" : "assistant-message"}`);
  message.append(node("div", "message-avatar", isUser ? "H" : "✦"));
  const body = node("div");
  body.append(node("p", "", text), node("span", "message-time", "Just now"));
  message.append(body);
  const chat = $("#chat-messages");
  chat.append(message);
  chat.scrollTop = chat.scrollHeight;
}

async function submitQuestion(question) {
  appendMessage("user", question);
  try {
    const response = await requestJson(API.assistant, {
      method: "POST",
      body: JSON.stringify({ question }),
    });
    appendMessage("assistant", response.answer);
  } catch (error) {
    appendMessage("assistant", error.message);
    console.error("Assistant request failed:", error);
  }
}

function setupEvents() {
  document.addEventListener("click", (event) => {
    const pageLink = event.target.closest("[data-page-link]");
    if (pageLink) navigate(pageLink.dataset.pageLink);
  });

  $("#mobile-menu").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  $("#quick-search-button").addEventListener("click", () => {
    navigate("overview");
    loadFeatured($("#quick-search-input").value.trim());
  });
  $("#quick-search-input").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      $("#quick-search-button").click();
    }
  });

  let searchTimer;
  $("#event-search").addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(loadHackathons, 180);
  });
  $("#category-filter").addEventListener("change", loadHackathons);
  $("#format-filter").addEventListener("change", loadHackathons);

  $("#idea-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = $("#idea-theme");
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = "Thinking...";
    try {
      const response = await requestJson(API.ideas, {
        method: "POST",
        body: JSON.stringify({ theme: input.value.trim() }),
      });
      const results = $("#idea-results");
      results.replaceChildren();
      response.ideas.forEach((idea, index) => {
        const card = node("article", "idea-card");
        card.append(node("div", "idea-number", `0${index + 1}`));
        card.append(node("h3", "", idea.title));
        card.append(node("p", "", idea.description));
        card.append(node("h4", "", "A STARTER STACK"));
        const tags = node("div", "stack-tags");
        idea.stack.forEach((technology) => tags.append(node("span", "stack-tag", technology)));
        card.append(tags);
        const firstStep = node("div", "first-step");
        firstStep.append(node("strong", "", "First step: "), document.createTextNode(idea.first_step));
        card.append(firstStep);
        results.append(card);
      });
      $("#empty-ideas").hidden = true;
      $("#idea-results-heading").hidden = false;
      results.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      showToast(error.message);
      console.error("Could not generate ideas:", error);
    } finally {
      submit.disabled = false;
      submit.replaceChildren(document.createTextNode("Generate ideas "), node("span", "", "✦"));
    }
  });

  $$(".suggestion-chip").forEach((button) => {
    button.addEventListener("click", () => {
      $("#idea-theme").value = button.textContent;
      $("#idea-theme").focus();
    });
  });

  $("#chat-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#chat-input");
    const question = input.value.trim();
    if (!question) return;
    input.value = "";
    submitQuestion(question);
  });
  $$(".prompt-chips button").forEach((button) => {
    button.addEventListener("click", () => submitQuestion(button.textContent));
  });

  $$(".resource-filter").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".resource-filter").forEach((filter) => filter.classList.toggle("active", filter === button));
      renderResources(button.dataset.resourceFilter);
    });
  });

  $("#dialog-close").addEventListener("click", () => $("#event-dialog").close());
  $("#event-dialog").addEventListener("click", (event) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") $("#sidebar").classList.remove("open");
  });
}

function initialize() {
  setupEvents();
  renderResources();
  renderDeadlines();
  loadFeatured();
}

document.addEventListener("DOMContentLoaded", initialize);
