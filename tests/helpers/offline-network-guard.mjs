// Preloaded in the Node test runner and its workers. Tests may replace fetch
// with fixtures, but an accidental fall-through must never reach a provider.
// This is a test guard, not an OS sandbox for arbitrary subprocesses.
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";
import dgram from "node:dgram";
import { syncBuiltinESMExports } from "node:module";

const blocked = () => {
  // Do not include URLs, headers or request bodies in errors/test reports.
  throw new Error("OFFLINE_NETWORK_BLOCKED: provide an explicit local fixture");
};
globalThis.fetch = async () => blocked();
http.request = http.get = https.request = https.get = blocked;
net.connect = net.createConnection = net.Socket.prototype.connect = blocked;
tls.connect = blocked;
dgram.createSocket = blocked;
syncBuiltinESMExports();
