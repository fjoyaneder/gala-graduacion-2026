import { externalProvider } from "./external-provider.js";

function demoProvider(scenario) {
  let attempted = 0;
  return {
    mode: "demo",
    async upload(_file, { onProgress }) {
      attempted += 1;
      const fails = scenario === "error" || (scenario === "partial" && attempted === 2);
      for (const progress of [25, 50, 75, 100]) {
        await new Promise(resolve => setTimeout(resolve, 250));
        if (fails && progress === 50) throw new Error("Error simulado");
        onProgress(scenario === "indeterminate" ? null : progress);
      }
      return { confirmed: true };
    }
  };
}

export function storageProvider(storage, { location, nativeProvider } = {}) {
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location?.hostname);
  const scenario = local ? new URLSearchParams(location.search).get("memoriesDemo") : null;
  if (local && (scenario !== null || storage?.mode === "demo")) return demoProvider(scenario);
  if (storage?.mode === "redirect" && ["external", "google-apps-script"].includes(storage.provider)) {
    return externalProvider(storage);
  }
  // A future adapter must verify the backend receipt before returning confirmed: true.
  if (storage?.mode === "native" && location?.protocol === "https:" &&
      nativeProvider?.id === storage.provider && typeof nativeProvider?.upload === "function") {
    return { mode: "native", upload: nativeProvider.upload.bind(nativeProvider) };
  }
  return null;
}
