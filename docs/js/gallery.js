import { createDemoCatalog, demoScenario } from "./gallery-service.js";
import { createViewer } from "./gallery-viewer.js";
import { storageProvider } from "./storage/storage-provider.js";

const byId = id => document.getElementById("gallery-" + id);
const scenario = demoScenario();
if (scenario) {
  const home = new URL("./index.html", location.href);
  home.searchParams.set("galleryDemo", scenario);
  home.hash = "experiencia";
  const memoriesDemo = new URLSearchParams(location.search).get("memoriesDemo");
  if (memoriesDemo !== null) home.searchParams.set("memoriesDemo", memoriesDemo);
  byId("back").href = home;
  byId("demo").hidden = false;
  if (scenario !== "disabled") initialize(home, memoriesDemo);
}

async function initialize(home, memoriesDemo) {
  const grid = byId("grid");
  const status = byId("status");
  const count = byId("count");
  const more = byId("more");
  const news = byId("new");
  const retry = byId("retry");
  const filters = [...document.querySelectorAll("[data-filter]")];
  const catalog = createDemoCatalog(scenario);
  const openViewer = createViewer();
  const items = new Map();
  const queued = new Map();
  const sizes = [1.5, .75, .93, 1.2, .8, 1.4];
  let filter = "all";
  let total = 0;
  let cursor = null;
  let loading = false;
  let initialized = false;
  let timer;
  let failures = 0;
  let pageSize = 24;
  let interval = 45_000;

  function visibleItems() {
    return [...items.values()].filter(item => filter === "all" || item.mediaType === filter);
  }

  function layout() {
    const css = getComputedStyle(grid);
    const columns = Number(css.getPropertyValue("--columns"));
    const width = (grid.clientWidth - (columns - 1) * parseFloat(css.columnGap)) / columns;
    if (width <= 0) return;
    const rows = Array(columns).fill(1);
    for (const tile of grid.children) {
      const column = rows.indexOf(Math.min(...rows));
      const span = Math.ceil((width / Number(tile.dataset.ratio) + 8) / 4);
      tile.style.gridColumn = column + 1;
      tile.style.gridRow = rows[column] + " / span " + span;
      rows[column] += span;
    }
  }

  const resize = new ResizeObserver(layout);
  resize.observe(grid);

  function skeleton() {
    grid.setAttribute("aria-busy", "true");
    for (const ratio of sizes) {
      const tile = document.createElement("li");
      const placeholder = document.createElement("div");
      placeholder.className = "gallery-skeleton";
      tile.dataset.ratio = ratio;
      tile.setAttribute("aria-hidden", "true");
      tile.append(placeholder);
      grid.append(tile);
    }
    layout();
  }

  function tileFor(item) {
    const tile = document.createElement("li");
    const card = document.createElement("button");
    const image = new Image(item.width, item.height);
    const video = item.mediaType === "video";
    tile.dataset.ratio = item.width / item.height;
    card.type = "button";
    card.setAttribute("aria-label", (video ? "Ver video: " : "Ver foto: ") + item.description);
    image.alt = "";
    image.decoding = "async";
    image.loading = "lazy";
    image.src = item.thumbnail;
    image.addEventListener("error", () => { image.hidden = true; });
    card.append(image);
    if (video) {
      const play = document.createElement("span");
      play.className = "gallery-play";
      play.textContent = item.duration ? "▶ 0:" + String(item.duration).padStart(2, "0") : "▶";
      play.setAttribute("aria-hidden", "true");
      card.append(play);
    }
    card.addEventListener("click", () => openViewer(visibleItems(), item.mediaId, card));
    tile.append(card);
    return tile;
  }

  function render({ append = false, added = [] } = {}) {
    const visible = visibleItems();
    if (append) {
      grid.append(...added.filter(item => filter === "all" || item.mediaType === filter).map(tileFor));
    } else {
      grid.replaceChildren(...visible.map(tileFor));
    }
    grid.removeAttribute("aria-busy");
    count.textContent = total === 1 ? "1 recuerdo" : total + " recuerdos";
    count.hidden = false;
    more.hidden = !cursor;
    status.textContent = !visible.length
      ? (filter !== "all" && total ? "Aún no hay recuerdos de este tipo" : "Aún no hay recuerdos") : "";
    status.hidden = !status.textContent;
    layout();
  }

  function showStatus(message) {
    status.textContent = message;
    status.hidden = false;
  }

  function schedule(delay = Math.min(interval * 2 ** failures, 300_000)) {
    clearTimeout(timer);
    if (initialized && !document.hidden && navigator.onLine) timer = setTimeout(refresh, delay);
  }

  async function refresh() {
    if (loading || document.hidden || !navigator.onLine) {
      schedule();
      return;
    }
    loading = true;
    try {
      const latest = queued.keys().next().value || items.keys().next().value;
      const page = await catalog.list({ after: latest, limit: pageSize });
      if (page.offline) {
        showStatus("Sin conexión");
        return;
      }
      if (page.items.length) {
        const merged = new Map(page.items.map(item => [item.mediaId, item]));
        for (const [id, item] of queued) if (!merged.has(id)) merged.set(id, item);
        queued.clear();
        for (const [id, item] of merged) if (!items.has(id)) queued.set(id, item);
        total = page.total;
        news.textContent = queued.size === 1 ? "1 nuevo recuerdo" : queued.size + " nuevos recuerdos";
        news.hidden = !queued.size;
        byId("announcement").textContent = news.textContent;
      }
      failures = 0;
      if (items.size && ["Sin conexión", "No pudimos cargar los recuerdos"].includes(status.textContent)) {
        status.hidden = true;
      }
      retry.hidden = true;
    } catch (_) {
      failures = Math.min(failures + 1, 4);
      showStatus("No pudimos cargar los recuerdos");
      retry.hidden = false;
    } finally {
      loading = false;
      schedule();
    }
  }

  async function load(append = false) {
    if (loading) return;
    if (!navigator.onLine) {
      showStatus("Sin conexión");
      return;
    }
    loading = true;
    retry.hidden = true;
    more.disabled = true;
    if (!append) {
      showStatus("Cargando recuerdos…");
      grid.replaceChildren();
      skeleton();
    }
    try {
      const page = await catalog.list({ before: append ? cursor : null, limit: pageSize });
      if (page.offline) {
        grid.replaceChildren();
        grid.removeAttribute("aria-busy");
        showStatus("Sin conexión");
        return;
      }
      const added = page.items.filter(item => !items.has(item.mediaId));
      for (const item of added) items.set(item.mediaId, item);
      cursor = page.next;
      total = page.total;
      initialized = true;
      byId("tools").hidden = false;
      render({ append, added });
      if (append && more.hidden && added.length) filters.find(button => button.dataset.filter === filter).focus({ preventScroll: true });
    } catch (_) {
      if (!append) grid.replaceChildren();
      grid.removeAttribute("aria-busy");
      showStatus("No pudimos cargar los recuerdos");
      retry.hidden = false;
    } finally {
      more.disabled = false;
      loading = false;
      schedule(scenario === "live" && !append ? 4000 : undefined);
    }
  }

  for (const button of filters) {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      for (const option of filters) option.setAttribute("aria-pressed", String(option === button));
      render();
    });
  }
  news.addEventListener("click", () => {
    const ordered = [...queued, ...items];
    items.clear();
    for (const [id, item] of ordered) items.set(id, item);
    queued.clear();
    news.hidden = true;
    byId("announcement").textContent = "";
    render();
    const activeFilter = filters.find(button => button.dataset.filter === filter);
    activeFilter.focus();
  });
  more.addEventListener("click", () => load(true));
  retry.addEventListener("click", () => {
    retry.hidden = true;
    if (initialized) refresh();
    else load();
  });
  window.addEventListener("offline", () => {
    clearTimeout(timer);
    showStatus("Sin conexión");
  });
  window.addEventListener("online", () => initialized ? schedule(0) : load());
  document.addEventListener("visibilitychange", () => schedule(document.hidden ? undefined : 0));

  try {
    const response = await fetch("./config/evento.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Configuration unavailable");
    const config = await response.json();
    const settings = config.experience?.smartGallery;
    if (Number.isInteger(settings?.pageSize)) pageSize = Math.max(1, Math.min(30, settings.pageSize));
    if (Number.isFinite(settings?.refreshIntervalSeconds)) {
      interval = Math.max(30, Math.min(60, settings.refreshIntervalSeconds)) * 1000;
    }
    const provider = storageProvider(config.storage, { location });
    if (config.features?.memories !== false && provider) {
      const share = byId("share");
      const landing = new URL(home);
      landing.hash = "titulo-recuerdos";
      share.href = memoriesDemo === null && provider.mode === "redirect" ? provider.url : landing;
      if (provider.mode === "redirect") share.rel = "noreferrer";
      share.hidden = false;
    }
  } catch (_) {
    // The local demo still works without an event configuration.
  }
  load();
}
