function doGet() {
  const page = HtmlService.createTemplateFromFile("Index");
  try {
    const config = config_();
    page.open = isOpen_(config);
    page.home = config.home;
    page.rules = JSON.stringify({
      photos: config.photos, videos: config.videos, photoMB: config.photoMB,
      videoMB: config.videoMB, formats: FORMATS
    });
  } catch (_) {
    page.open = false;
    page.home = "";
    page.rules = "{}";
  }
  return page.evaluate().setTitle("Comparte tus recuerdos · EventFlow")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

function reserveUpload(request) {
  return response_("reserveUpload", request?.uploadId, trace => reserve_(request, trace));
}

function uploadMemory(form) {
  return response_("uploadMemory", form?.uploadId, trace => store_(form, trace));
}

function response_(method, uploadId, action) {
  const correlationId = typeof uploadId === "string" &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(uploadId) ? uploadId : null;
  const started = Date.now();
  let currentStage;
  const trace = (stage, details = {}, failed = false) => {
    const entry = { method, correlationId, stage, durationMs: Date.now() - started, ...details };
    if (failed) console.error(entry);
    else console.log(entry);
    currentStage = stage;
  };
  trace("BACKEND_REQUEST_RECEIVED");
  try {
    const result = { ok: true, ...action(trace) };
    trace("BACKEND_RESPONSE_CREATED", { code: "OK" });
    return result;
  } catch (error) {
    const code = error?.publicCode || "RETRY";
    trace("BACKEND_RESPONSE_CREATED", {
      code, failedAfter: currentStage, reason: safeFailureReason_(error),
      ...(error?.operatorMessage ? { detail: error.operatorMessage } : {})
    }, true);
    return { ok: false, code };
  }
}

function safeFailureReason_(error) {
  if (error?.publicCode) return "VALIDATION_OR_OPERATION";
  const message = String(error?.message || "");
  // Provider messages can contain private IDs and filenames.
  if (/quota|limit exceeded|too large/i.test(message)) return "LIMIT";
  if (/permission|forbidden|not authorized|access denied/i.test(message)) return "PERMISSION";
  if (/not found|404/i.test(message)) return "NOT_FOUND";
  if (error?.name === "ReferenceError") return "REFERENCE_ERROR";
  if (error?.name === "TypeError") return "TYPE_ERROR";
  if (error?.name === "SyntaxError") return "SYNTAX_ERROR";
  return "UNEXPECTED_ERROR";
}

function fail_(code, operatorMessage) {
  const error = new Error(code);
  error.publicCode = code;
  error.operatorMessage = operatorMessage;
  throw error;
}

function locked_(action) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) fail_("RETRY");
  try {
    const config = config_();
    return action(config);
  } finally {
    lock.releaseLock();
  }
}

// Run from the Apps Script editor as the account that deploys the application.
function diagnosticarRecepcion_() {
  let stage = "Propiedades del script";
  try {
    const config = config_();
    validateSetup_(config);
    console.info(isOpen_(config) ? "Evento abierto." : "Evento cerrado. Revisa EVENT_ENABLED y las fechas.");
    stage = "Registro de reservas";
    state_(config);
    stage = "Servicio avanzado de Drive API v3";
    Drive.About.get({ fields: "storageQuota(limit,usage)" });
    stage = "Carpeta del evento y Fotografias";
    destination_(config, "photo");
    stage = "Carpeta Videos";
    destination_(config, "video");
    console.info("Propiedades, acceso a Drive y carpetas verificados.");
  } catch (error) {
    console.error(stage + ": " + (error.operatorMessage ||
      "No se pudo verificar esta etapa. Revisa la autorización y el acceso de la cuenta propietaria."));
  }
}
