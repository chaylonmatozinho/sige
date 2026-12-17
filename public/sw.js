// Service worker mínimo: permite instalar o SIGE na tela inicial do celular.
// Não guarda dados em cache; tudo vem sempre do servidor.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
