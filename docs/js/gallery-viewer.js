export function createViewer() {
  const dialog = document.querySelector(".gallery-viewer");
  const byId = id => document.getElementById("viewer-" + id);
  const stage = byId("stage");
  const zoom = byId("zoom");
  const prev = byId("prev");
  const next = byId("next");
  let items = [];
  let index = 0;
  let opener;
  let scrollPosition;
  let touchStart;

  function clearMedia() {
    const video = stage.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    stage.replaceChildren();
    touchStart = null;
    stage.classList.remove("is-zoomed");
    stage.scrollTo(0, 0);
    zoom.setAttribute("aria-pressed", "false");
    zoom.textContent = "Ampliar";
  }

  function render() {
    clearMedia();
    const item = items[index];
    const video = item.mediaType === "video";
    const media = document.createElement(video ? "video" : "img");
    zoom.hidden = video;
    byId("position").textContent = (index + 1) + " / " + items.length;
    prev.disabled = index === 0;
    next.disabled = index === items.length - 1;
    if (video) {
      media.controls = true;
      media.playsInline = true;
      media.preload = "metadata";
      media.poster = item.thumbnail;
      media.setAttribute("aria-label", item.description);
    } else {
      media.alt = item.description;
      media.decoding = "async";
    }
    media.addEventListener("error", () => {
      if (!stage.contains(media)) return;
      const message = document.createElement("p");
      message.textContent = video ? "Este video no se puede reproducir." : "No pudimos mostrar esta foto.";
      stage.replaceChildren(message);
      zoom.hidden = true;
    });
    stage.replaceChildren(media);
    media.src = item.preview;
  }

  function move(delta) {
    if (index + delta < 0 || index + delta >= items.length) return;
    index += delta;
    render();
    if (dialog.ownerDocument.activeElement.disabled) byId("close").focus();
  }

  byId("close").addEventListener("click", () => dialog.close());
  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  zoom.addEventListener("click", () => {
    const expanded = stage.classList.toggle("is-zoomed");
    zoom.setAttribute("aria-pressed", String(expanded));
    zoom.textContent = expanded ? "Reducir" : "Ampliar";
  });
  dialog.addEventListener("keydown", event => {
    if (event.target.tagName === "VIDEO") return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  stage.addEventListener("touchstart", event => {
    const touch = event.touches[0];
    touchStart = event.touches.length === 1 && !stage.querySelector("video") &&
      !stage.classList.contains("is-zoomed") ? [touch.clientX, touch.clientY] : null;
  }, { passive: true });
  stage.addEventListener("touchend", event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - touchStart[0];
    const y = touch.clientY - touchStart[1];
    touchStart = null;
    if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) move(x < 0 ? 1 : -1);
  }, { passive: true });
  stage.addEventListener("touchcancel", () => { touchStart = null; });
  dialog.addEventListener("close", () => {
    clearMedia();
    items = [];
    document.documentElement.classList.remove("viewer-open");
    window.scrollTo(...scrollPosition);
    opener?.focus({ preventScroll: true });
  });

  return (list, mediaId, card) => {
    items = list;
    index = items.findIndex(item => item.mediaId === mediaId);
    opener = card;
    scrollPosition = [window.scrollX, window.scrollY];
    render();
    document.documentElement.classList.add("viewer-open");
    dialog.showModal();
  };
}
