const demoModes = new Set(["live", "empty", "error", "loading", "offline", "video-error", "disabled"]);
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function demoScenario() {
  if (!loopback.has(location.hostname)) return null;
  const scenario = new URLSearchParams(location.search).get("galleryDemo");
  return demoModes.has(scenario) ? scenario : null;
}

const demoAssets = [
  ["salon", "Luces cálidas en un salón", 960, 620],
  ["copas", "Copas sobre una mesa iluminada", 630, 900],
  ["telon", "Telón iluminado sobre el escenario", 960, 720],
  ["candelas", "Velas y reflejos dorados", 650, 920],
  ["jardin", "Luces suspendidas en un jardín", 960, 640],
  ["mesa", "Mesa de gala vista desde arriba", 900, 730],
  ["flores", "Arreglo floral en tonos champaña", 680, 920],
  ["destellos", "Destellos sobre el escenario", 480, 300]
];

function demoRecord(sequence, asset, scenario) {
  const [name, description, width, height] = asset;
  const video = name === "destellos";
  const mediaURL = path => new URL("../gallery-demo/" + path, import.meta.url).href;
  return {
    mediaId: "demo-" + sequence,
    eventId: "denham-gala-2026",
    mediaType: video ? "video" : "photo",
    mimeType: video ? "video/webm" : "image/jpeg",
    width, height,
    description,
    duration: video ? 3 : null,
    createdAt: new Date(Date.UTC(2026, 11, 4, 22, sequence)).toISOString(),
    status: sequence === 1 ? "pending" : sequence === 2 ? "rejected"
      : sequence === 3 ? "hidden" : "approved",
    thumbnail: mediaURL(name + "-thumb.jpg"),
    preview: mediaURL(video
      ? (scenario === "video-error" ? "sin-video.webm" : "destellos.webm")
      : name + ".jpg")
  };
}

export function createDemoCatalog(scenario) {
  const records = Array.from({ length: 38 }, (_, index) =>
    demoRecord(index + 1, demoAssets[index % demoAssets.length], scenario)).reverse();
  const published = records.filter(record => record.status === "approved");
  let queries = 0;
  return {
    async list({ before, after, limit }) {
      if (scenario === "error") throw new Error("Demo request failed");
      if (scenario === "offline") return { offline: true, items: [], total: 0, next: null };
      if (scenario === "empty") return { items: [], total: 0, next: null };
      if (!before && !after && scenario === "loading") {
        await new Promise(resolve => setTimeout(resolve, 10_000));
      }
      if (after && queries++ === 0) {
        published.unshift(demoRecord(40, demoAssets[1], scenario),
          demoRecord(39, demoAssets[2], scenario));
      }
      const offset = before ? published.findIndex(item => item.mediaId === before) + 1 : 0;
      const end = after ? published.findIndex(item => item.mediaId === after) : published.length;
      const items = published.slice(offset, Math.min(offset + limit, end));
      return {
        items,
        total: published.length,
        next: offset + items.length < end ? items.at(-1).mediaId : null
      };
    }
  };
}
