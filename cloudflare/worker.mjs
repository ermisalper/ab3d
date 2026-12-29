// Standalone entry. The Sites build still uses worker/index.ts directly.
import site from "../dist/server/index.js";
import { standaloneWorker } from "./gateway.mjs";

export default standaloneWorker(site);
