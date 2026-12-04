const RESERVATION_MS = 30 * 60 * 1000;
const MAX_PENDING = 25;
const FILE_FIELDS = "id,parents,size,trashed,appProperties";

function state_(config) {
  const raw = config.props.getProperty(STATE_KEY);
  if (!raw) {
    return { event: config.id, folder: config.folder, committed: 0, pending: {},
      key: Utilities.getUuid() + Utilities.getUuid() };
  }
  const state = JSON.parse(raw);
  if (state.event !== config.id || state.folder !== config.folder) {
    fail_("CONFIG", "MEMORIES_STATE está asociado a otro EVENT_ID o DRIVE_FOLDER_ID.");
  }
  return state;
}

function save_(config, state) {
  config.props.setProperty(STATE_KEY, JSON.stringify(state));
}

function privateFolder_(id, label) {
  const folder = Drive.Files.get(id, { fields: "id,mimeType,ownedByMe,trashed" });
  if (!folder.ownedByMe || folder.trashed || folder.mimeType !== "application/vnd.google-apps.folder") {
    fail_("CONFIG", label + " debe ser una carpeta activa de Mi unidad, propiedad de quien ejecuta la app.");
  }
  const result = Drive.Permissions.list(id, { fields: "nextPageToken,permissions(type,role)" });
  if (result.nextPageToken || result.permissions?.length !== 1 ||
      result.permissions[0].type !== "user" || result.permissions[0].role !== "owner") {
    fail_("CONFIG", label + " debe tener únicamente permiso de propietario. Revisa los accesos heredados.");
  }
}

function destination_(config, category) {
  privateFolder_(config.folder, "La carpeta del evento");
  const name = category === "photo" ? "Fotografias" : "Videos";
  const children = Drive.Files.list({
    q: "'" + config.folder + "' in parents and name = '" + name +
      "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false",
    fields: "nextPageToken,files(id)", pageSize: 2
  });
  if (children.nextPageToken || children.files?.length !== 1) {
    fail_("CONFIG", "Debe existir exactamente una subcarpeta llamada " + name + " dentro de la carpeta del evento.");
  }
  const id = children.files[0].id;
  privateFolder_(id, name);
  return id;
}

function mac_(value, state) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value, state.key))
    .replace(/=+$/, "");
}

function makeTicket_(entry, state) {
  const value = [entry.driveId, entry.uploadId, entry.size, entry.extension, entry.parent].join(".");
  return value + "." + mac_(value, state);
}

function readTicket_(ticket, state) {
  if (typeof ticket !== "string" || ticket.length > 512) fail_("EXPIRED");
  const split = ticket.lastIndexOf(".");
  const value = ticket.slice(0, split);
  const actual = ticket.slice(split + 1);
  const expected = mac_(value, state);
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) {
    difference |= (actual.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  }
  if (difference) fail_("EXPIRED");
  const [driveId, uploadId, size, extension, parent] = value.split(".");
  return { driveId, uploadId, size: Number(size), extension, parent };
}

function reserve_(request, trace) {
  return locked_(config => {
    authorize_(config, request?.code);
    trace("EVENT_VALIDATED");
    if (request.consent !== true ||
        !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(request.uploadId)) fail_("FORMAT");
    const format = format_(request.name);
    validateSize_(request.size, format, config);
    trace("RESERVATION_METADATA_VALIDATED", { size: request.size, mimeType: format.mime });
    const state = state_(config);
    const now = Date.now();
    for (const [id, entry] of Object.entries(state.pending)) {
      if (!entry.started && now - entry.created > RESERVATION_MS) delete state.pending[id];
    }
    const previous = state.pending[request.uploadId];
    if (previous) {
      if (previous.size !== request.size || previous.extension !== format.extension) fail_("FORMAT");
      return { ticket: makeTicket_(previous, state) };
    }
    const pending = Object.values(state.pending);
    if (pending.length >= MAX_PENDING) fail_("RATE");
    const reserved = pending.reduce((total, entry) => total + entry.size, 0) + request.size;
    if (state.committed + reserved > config.storageGB * GB) fail_("FULL");
    const cache = CacheService.getScriptCache();
    const admissions = "admissions:" + config.id + ":" + Math.floor(now / 60000);
    const count = Number(cache.get(admissions) || 0);
    if (count >= 30) fail_("RATE");
    cache.put(admissions, String(count + 1), 90);
    trace("DRIVE_QUOTA_CHECK_STARTED");
    const quota = Drive.About.get({ fields: "storageQuota(limit,usage)" }).storageQuota;
    if (quota?.limit && Number(quota.limit) - Number(quota.usage) < reserved) fail_("FULL");
    trace("DRIVE_DESTINATION_CHECK_STARTED");
    const parent = destination_(config, format.category);
    trace("DRIVE_ID_REQUEST_STARTED");
    const driveId = Drive.Files.generateIds({ count: 1, space: "drive" }).ids[0];
    const entry = { uploadId: request.uploadId, driveId, parent, size: request.size,
      extension: format.extension, created: now };
    trace("RESERVATION_SAVE_STARTED");
    state.pending[entry.uploadId] = entry;
    save_(config, state);
    return { ticket: makeTicket_(entry, state) };
  });
}

function getStored_(id) {
  try {
    return Drive.Files.get(id, { fields: FILE_FIELDS });
  } catch (error) {
    if (/\b404\b|\bfile not found\b/i.test(String(error.message))) return null;
    throw error;
  }
}

function verifyStored_(file, entry, config) {
  if (file.id !== entry.driveId || file.trashed || Number(file.size) !== entry.size ||
      !file.parents?.includes(entry.parent) || file.appProperties?.event !== config.id ||
      file.appProperties?.uploadId !== entry.uploadId) {
    fail_("CONFIG", "Los metadatos del archivo en Drive no coinciden con la reserva.");
  }
}

function commit_(config, state, entry) {
  state.committed += entry.size;
  delete state.pending[entry.uploadId];
  save_(config, state);
}

function store_(form, trace) {
  return locked_(config => {
    authorize_(config, form?.code);
    trace("EVENT_VALIDATED");
    if (form.consent !== "yes") fail_("FORMAT");
    const state = state_(config);
    const ticket = readTicket_(form.ticket, state);
    const entry = state.pending[ticket.uploadId];
    if (entry && makeTicket_(entry, state) !== form.ticket) fail_("EXPIRED");
    if (entry?.started || !entry) {
      trace("DRIVE_RETRY_CHECK_STARTED");
      const stored = getStored_(ticket.driveId);
      if (stored) {
        verifyStored_(stored, ticket, config);
        if (entry) commit_(config, state, entry);
        return { stored: true };
      }
    }
    if (!entry || (!entry.started && Date.now() - entry.created > RESERVATION_MS)) fail_("EXPIRED");

    let format;
    try {
      format = validateBlob_(form.media, entry, config, trace);
      trace("FILE_VALIDATED", { size: entry.size, mimeType: format.mime });
    } catch (error) {
      if (!entry.started && ["FORMAT", "SIZE"].includes(error.publicCode)) {
        delete state.pending[entry.uploadId];
        save_(config, state);
      }
      throw error;
    }
    trace("DRIVE_DESTINATION_CHECK_STARTED");
    if (destination_(config, format.category) !== entry.parent) {
      fail_("CONFIG", "La carpeta de destino cambió después de reservar el archivo.");
    }
    if (!isOpen_(config) || config.props.getProperty("EVENT_ENABLED") !== "true") fail_("CLOSED");
    const stem = form.media.getName().replace(/\.[^.]+$/, "").normalize("NFKD")
      .replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || "recuerdo";
    const name = stem + "-" + entry.driveId + "." + format.extension;
    const blob = form.media.setContentType(format.mime).setName(name);
    entry.started = Date.now();
    save_(config, state);
    trace("DRIVE_WRITE_STARTED");
    try {
      Drive.Files.create({
        id: entry.driveId, name, mimeType: format.mime, parents: [entry.parent],
        appProperties: { event: config.id, uploadId: entry.uploadId }
      }, blob, { fields: "id" });
    } catch (error) {
      // An ambiguous error may mean Drive already wrote the file.
      const stored = getStored_(entry.driveId);
      if (!stored) {
        if (/storageQuotaExceeded|storage quota/i.test(String(error.message))) fail_("FULL");
        throw error;
      }
    }
    const stored = getStored_(entry.driveId);
    if (!stored) fail_("RETRY");
    verifyStored_(stored, entry, config);
    trace("DRIVE_WRITE_COMPLETED");
    commit_(config, state, entry);
    return { stored: true };
  });
}

// Execute from the Apps Script editor with EVENT_ENABLED=false.
function reconcileClosedEvent_() {
  return locked_(config => {
    if (config.enabled) fail_("CONFIG");
    const state = state_(config);
    for (const entry of Object.values(state.pending)) {
      if (Date.now() - (entry.started || entry.created) < RESERVATION_MS) continue;
      const stored = entry.started ? getStored_(entry.driveId) : null;
      if (stored) {
        verifyStored_(stored, entry, config);
        state.committed += entry.size;
      }
      delete state.pending[entry.uploadId];
    }
    save_(config, state);
  });
}
