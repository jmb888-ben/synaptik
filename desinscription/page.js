const token = window.location.hash.slice(1);
if (/^[0-9a-f]{64}\.[0-9a-f]{64}$/.test(token)) {
  const status = document.querySelector("#status");
  const configuredOrigin = document.querySelector('meta[name="prospect-service"]').content;
  try {
    const service = new URL(configuredOrigin);
    if (service.protocol !== "https:" || service.username || service.password ||
        service.pathname !== "/" || service.search || service.hash) {
      throw new Error("Adresse du service invalide.");
    }
    const form = document.querySelector("#unsubscribe");
    form.action = new URL("/desinscription/" + token, service).href;
    form.hidden = false;
    status.textContent = "Confirmez pour retirer votre adresse des prochains e-mails de prospection.";
    history.replaceState(null, "", window.location.pathname);
  } catch {
    status.textContent = "La désinscription en ligne est momentanément indisponible.";
  }
}
