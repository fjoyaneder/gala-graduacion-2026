function format_(name) {
  const extension = typeof name === "string" && name.length <= 255
    ? name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] : null;
  if (!extension || !Object.prototype.hasOwnProperty.call(FORMATS, extension)) fail_("FORMAT");
  const [category, mime] = FORMATS[extension];
  return { extension, category, mime };
}

function validateSize_(size, format, config) {
  const max = format.category === "photo" ? config.photoMB : config.videoMB;
  if (!Number.isSafeInteger(size) || size <= 0 || size > max * MB) fail_("SIZE");
}

function validateBlob_(blob, reservation, config, trace) {
  if (!blob || typeof blob.getBytes !== "function") fail_("FORMAT");
  const format = format_(blob.getName());
  if (format.extension !== reservation.extension) fail_("FORMAT");
  trace("FILE_READ_STARTED");
  const bytes = blob.getBytes();
  trace("FILE_READ_COMPLETED", { size: bytes.length, mimeType: format.mime });
  validateSize_(bytes.length, format, config);
  if (bytes.length !== reservation.size) fail_("SIZE");
  if (!signature_(bytes, format.extension)) fail_("FORMAT");
  return format;
}

function signature_(bytes, extension) {
  const unsigned = index => bytes[index] & 255;
  const ascii = (offset, length) =>
    String.fromCharCode(...bytes.slice(offset, offset + length).map(v => v & 255));
  if (bytes.length < 12) return false;
  if (extension === "jpg" || extension === "jpeg") {
    return unsigned(0) === 255 && unsigned(1) === 216 && unsigned(2) === 255;
  }
  if (extension === "png") {
    return [137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => unsigned(index) === value);
  }
  if (extension === "webp") return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
  // Inspect the major and compatible brands in the ISO Base Media File Type box.
  if (ascii(4, 4) !== "ftyp") return false;
  const size = unsigned(0) * 16777216 + unsigned(1) * 65536 + unsigned(2) * 256 + unsigned(3);
  if (size < 16 || size > Math.min(bytes.length, 4096) || size % 4) return false;
  const brands = [ascii(8, 4)];
  for (let offset = 16; offset < size; offset += 4) brands.push(ascii(offset, 4));
  const heic = ["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs"];
  const has = options => brands.some(brand => options.includes(brand));
  if (extension === "heic") return has(heic);
  if (extension === "heif") return has([...heic, "mif1", "msf1"]) && !has(["avif", "avis"]);
  if (extension === "mov") return has(["qt  "]);
  return !has([...heic, "mif1", "msf1", "avif", "avis", "qt  "]) &&
    has(["isom", "iso2", "iso4", "iso5", "iso6", "iso8", "mp41", "mp42", "avc1", "hvc1", "dash", "M4V "]);
}
