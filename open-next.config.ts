import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Configuração padrão do OpenNext para Cloudflare Workers.
// O site não usa ISR/cache incremental, então não precisa de KV/R2.
export default defineCloudflareConfig();
