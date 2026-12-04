import { storageProvider } from "./storage/storage-provider.js";

const mb = 1_000_000;
const bytes = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 });
const size = value => value >= mb ? `${bytes.format(value / mb)} MB` :
  `${bytes.format(Math.ceil(value / 1000))} KB`;
const element = id => document.getElementById(`recuerdos-${id}`);

function configureUploads(provider, limits) {
  const dialog = element("dialogo");
  const open = element("abrir");
  const close = element("cerrar");
  const files = element("archivos");
  const camera = element("camara");
  const selection = element("seleccion");
  const validation = element("validacion");
  const list = element("lista");
  const send = element("enviar");
  const status = element("estado");
  const totalProgress = element("progreso");
  const success = element("exito");
  const formats = new Map();
  const items = [];
  let busy = false;
  let returnHome = false;

  for (const [category, entries] of Object.entries(limits.formats)) {
    for (const [extension, types] of Object.entries(entries)) {
      formats.set(extension, { category, types });
    }
  }
  files.accept = [...formats.keys()].map(extension => `.${extension}`).join(",");
  element("limites").textContent =
    `Hasta ${limits.maxPhotos} fotos de ${limits.maxPhotoSizeMB} MB y ${limits.maxVideos} videos de ${limits.maxVideoSizeMB} MB. Máximo total de ${limits.maxBatchSizeMB} MB.`;
  element("demo").hidden = provider.mode !== "demo";

  function totalSize() {
    return items.reduce((total, item) => total + item.file.size, 0);
  }

  function updateSelection() {
    element("total").textContent = `${items.length} archivo(s) · ${size(totalSize())} en total`;
    const retry = items.some(item => item.state === "Reintentar");
    send.textContent = retry ? "Reintentar pendientes" : "Confirmar envío";
    send.disabled = busy || !items.some(item => item.state !== "Enviado");
    close.disabled = files.disabled = camera.disabled = busy;
    for (const item of items) item.remove.disabled = busy;
  }

  function updateProgress() {
    const sent = items.filter(item => item.state === "Enviado").length;
    const message = `${sent} de ${items.length} archivos enviados.`;
    if (status.textContent !== message) status.textContent = message;
    if (items.some(item => item.progress === null)) {
      totalProgress.removeAttribute("value");
      return;
    }
    const uploaded = items.reduce((total, item) => total + item.file.size * item.progress / 100, 0);
    totalProgress.value = totalSize() ? 100 * uploaded / totalSize() : 0;
  }

  function validate(file, format) {
    if (!format || (file.type && file.type !== "application/octet-stream" &&
        !format.types.includes(file.type))) return "formato incompatible";
    if (!file.size) return "archivo vacío";
    const photo = format.category === "photos";
    const maxSize = photo ? limits.maxPhotoSizeMB : limits.maxVideoSizeMB;
    const maxCount = photo ? limits.maxPhotos : limits.maxVideos;
    if (file.size > maxSize * mb) return `supera ${maxSize} MB`;
    if (items.filter(item => item.category === format.category).length >= maxCount) {
      return `se alcanzó el máximo de ${maxCount} ${photo ? "fotos" : "videos"}`;
    }
    if (totalSize() + file.size > limits.maxBatchSizeMB * mb) {
      return `la selección superaría ${limits.maxBatchSizeMB} MB`;
    }
    if (items.some(item => item.file.name === file.name && item.file.size === file.size &&
        item.file.lastModified === file.lastModified)) return "ya está seleccionado";
    return "";
  }

  function addItem(file, category) {
    const row = document.createElement("li");
    const details = document.createElement("div");
    const name = document.createElement("span");
    const info = document.createElement("small");
    const progress = document.createElement("progress");
    const remove = document.createElement("button");
    const item = { file, category, row, info, bar: progress, remove, progress: 0, state: "Pendiente" };

    if (category === "photos") {
      const image = document.createElement("img");
      item.preview = URL.createObjectURL(file);
      image.alt = "";
      image.addEventListener("error", () => {
        image.remove();
        URL.revokeObjectURL(item.preview);
        item.preview = null;
      }, { once: true });
      image.src = item.preview;
      row.append(image);
    }
    details.className = "recuerdos-archivo";
    name.textContent = file.name;
    info.textContent = `${size(file.size)} · Pendiente`;
    progress.max = 100;
    progress.hidden = true;
    progress.setAttribute("aria-label", `Progreso de ${file.name}`);
    details.append(name, info, progress);
    remove.type = "button";
    remove.textContent = "Quitar";
    remove.setAttribute("aria-label", `Quitar ${file.name}`);
    remove.addEventListener("click", () => {
      items.splice(items.indexOf(item), 1);
      if (item.preview) URL.revokeObjectURL(item.preview);
      row.remove();
      updateSelection();
      if (!totalProgress.hidden) updateProgress();
      files.focus();
    });
    row.append(details, remove);
    list.append(row);
    items.push(item);
  }

  function pick(event) {
    const errors = [];
    for (const file of event.target.files) {
      const extension = file.name.split(".").pop().toLowerCase();
      const format = formats.get(extension);
      const error = validate(file, format);
      if (error) errors.push(`${file.name}: ${error}.`);
      else addItem(file, format.category);
    }
    event.target.value = "";
    validation.textContent = errors.join(" ");
    updateSelection();
    if (!totalProgress.hidden) updateProgress();
  }

  function updateItem(item, state, progress) {
    item.state = state;
    item.progress = progress;
    item.info.textContent = `${size(item.file.size)} · ${state}`;
    item.bar.hidden = state === "Reintentar";
    if (progress === null) item.bar.removeAttribute("value");
    else item.bar.value = progress;
  }

  async function upload() {
    if (busy || send.disabled) return;
    busy = true;
    validation.textContent = "";
    updateSelection();
    totalProgress.hidden = false;
    for (const item of items.filter(item => item.state !== "Enviado")) {
      updateItem(item, "Enviando", null);
      updateProgress();
      try {
        const receipt = await provider.upload(item.file, {
          onProgress(progress) {
            if (item.state !== "Enviando") return;
            const value = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null;
            updateItem(item, "Enviando", value);
            updateProgress();
          }
        });
        if (receipt?.confirmed !== true) throw new Error("Envío sin confirmar");
        updateItem(item, "Enviado", 100);
        item.remove.hidden = true;
      } catch {
        updateItem(item, "Reintentar", 0);
      }
      updateProgress();
    }
    busy = false;
    updateSelection();
    if (items.every(item => item.state === "Enviado")) {
      selection.hidden = true;
      success.hidden = false;
      success.querySelector("h3").focus();
    } else {
      status.textContent += " Puedes reintentar los archivos pendientes.";
      send.focus();
    }
  }

  function reset() {
    for (const item of items) {
      if (item.preview) URL.revokeObjectURL(item.preview);
    }
    items.length = 0;
    list.replaceChildren();
    validation.textContent = status.textContent = "";
    totalProgress.hidden = success.hidden = true;
    selection.hidden = false;
    updateSelection();
  }

  files.addEventListener("change", pick);
  camera.addEventListener("change", pick);
  send.addEventListener("click", upload);
  open.addEventListener("click", () => dialog.showModal());
  close.addEventListener("click", () => dialog.close());
  dialog.addEventListener("cancel", event => {
    if (busy) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    if (!success.hidden) reset();
    if (returnHome) {
      returnHome = false;
      document.querySelector(".encabezado h1").focus();
    } else {
      open.focus();
    }
  });
  element("mas").addEventListener("click", () => {
    reset();
    files.focus();
  });
  element("inicio").addEventListener("click", () => {
    returnHome = true;
    dialog.close();
  });
  window.addEventListener("pagehide", event => {
    if (!event.persisted) {
      for (const item of items) {
        if (item.preview) URL.revokeObjectURL(item.preview);
      }
    }
  });
  updateSelection();
  open.hidden = false;
}

async function startMemories({ nativeProvider } = {}) {
  const section = document.querySelector(".recuerdos");
  const service = element("servicio");
  try {
    const response = await fetch(new URL("../config/evento.json", import.meta.url), { cache: "no-cache" });
    if (!response.ok) throw new Error("Configuración no disponible");
    const config = await response.json();
    if (config.features?.memories === false) return;
    const provider = storageProvider(config.storage, { location: window.location, nativeProvider });
    if (provider?.mode === "redirect") {
      const link = element("enlace");
      link.href = provider.url;
      link.rel = "noreferrer";
      service.textContent = "Se abrirá el formulario externo de recepción de archivos.";
      link.hidden = false;
    } else if (provider && typeof element("dialogo").showModal === "function") {
      configureUploads(provider, config.uploads);
      if (provider.mode === "demo") service.textContent = "Simulación local de la carga de archivos.";
    } else {
      throw new Error("Recepción no disponible");
    }
  } catch {
    service.textContent = "La recepción de recuerdos aún no está disponible. Puedes consultar tu mesa desde esta página.";
  }
  section.hidden = false;
}

startMemories();
