import { demoScenario } from "./gallery-service.js";

const scenario = demoScenario();
if (scenario) {
  const link = document.querySelector("#abrir-galeria");
  const url = new URL(link.href);
  url.searchParams.set("galleryDemo", scenario);
  if (new URLSearchParams(location.search).has("memoriesDemo")) {
    url.searchParams.set("memoriesDemo", new URLSearchParams(location.search).get("memoriesDemo"));
  }
  link.href = url;
  document.querySelector("#experiencia").hidden = false;
}
