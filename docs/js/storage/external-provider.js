const appsScriptPath = /^\/(?:macros|a\/macros\/[\w.-]+)\/s\/[\w-]+\/exec$/;

export function externalProvider({ uploadUrl, allowedOrigins, provider }) {
  if (!uploadUrl || !Array.isArray(allowedOrigins)) return null;

  try {
    const url = new URL(uploadUrl);
    if (url.protocol !== "https:" || url.username || url.password ||
        !allowedOrigins.includes(url.origin)) return null;
    if (provider === "google-apps-script" &&
        (url.origin !== "https://script.google.com" || !appsScriptPath.test(url.pathname) ||
          url.search || url.hash)) return null;
    return { mode: "redirect", url: url.href };
  } catch {
    return null;
  }
}
