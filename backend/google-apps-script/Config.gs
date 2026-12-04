const MB = 1000000;
const GB = 1000000000;
const STATE_KEY = "MEMORIES_STATE";
const FORMATS = {
  jpg: ["photo", "image/jpeg"], jpeg: ["photo", "image/jpeg"],
  png: ["photo", "image/png"], webp: ["photo", "image/webp"],
  heic: ["photo", "image/heic"], heif: ["photo", "image/heif"],
  mp4: ["video", "video/mp4"], mov: ["video", "video/quicktime"]
};

function config_() {
  const props = PropertiesService.getScriptProperties();
  const values = props.getProperties();
  const limit = (key, fallback, ceiling) => {
    const value = Number(values[key] ?? fallback);
    if (!Number.isSafeInteger(value) || value < 1 || value > ceiling) fail_("CONFIG", key + " debe ser un entero entre 1 y " + ceiling + ".");
    return value;
  };
  const start = date_(values.EVENT_START_DATE);
  const end = date_(values.EVENT_END_DATE);
  const home = /^https:\/\/[\w.-]+(?::\d+)?(?:\/[\w.%-]+)*\/?$/.test(values.RETURN_URL || "")
    ? values.RETURN_URL.replace(/\/$/, "") + "/" : "";
  return {
    props, home, start, end,
    id: values.EVENT_ID,
    enabled: values.EVENT_ENABLED === "true",
    folder: values.DRIVE_FOLDER_ID,
    code: values.EVENT_ACCESS_CODE,
    photos: limit("MAX_PHOTOS", 10, 30),
    videos: limit("MAX_VIDEOS", 2, 10),
    photoMB: limit("MAX_PHOTO_SIZE_MB", 15, 50),
    videoMB: limit("MAX_VIDEO_SIZE_MB", 25, 50),
    storageGB: limit("MAX_EVENT_STORAGE_GB", 30, 10000)
  };
}

function date_(value) {
  return /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/.test(value || "")
    ? Date.parse(value) : NaN;
}

function isOpen_(config) {
  const now = Date.now();
  return config.enabled && now >= config.start && now < config.end;
}

function validateSetup_(config) {
  if (!/^[a-zA-Z0-9_-]{1,48}$/.test(config.id || "")) {
    fail_("CONFIG", "EVENT_ID admite de 1 a 48 letras ASCII, números, guiones o guiones bajos.");
  }
  if (!/^[\w-]{10,}$/.test(config.folder || "")) {
    fail_("CONFIG", "DRIVE_FOLDER_ID debe contener solo el ID de la carpeta del evento.");
  }
  if (!/^[\x21-\x7e]{12,128}$/.test(config.code || "")) {
    fail_("CONFIG", "EVENT_ACCESS_CODE requiere entre 12 y 128 caracteres ASCII sin espacios.");
  }
  if (!config.home) fail_("CONFIG", "RETURN_URL debe ser la URL HTTPS de EventFlow.");
}

function authorize_(config, code) {
  if (!isOpen_(config)) fail_("CLOSED");
  validateSetup_(config);

  // Use fixed-length digests for the comparison and bound failed attempts globally.
  const cache = CacheService.getScriptCache();
  const key = "failures:" + config.id;
  const failures = Number(cache.get(key) || 0);
  if (failures >= 30) fail_("RATE");
  const candidate = typeof code === "string" && code.length <= 128 ? code : "";
  const a = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, candidate);
  const b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, config.code);
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
  if (difference) {
    cache.put(key, String(failures + 1), 60);
    fail_("CODE");
  }
}
