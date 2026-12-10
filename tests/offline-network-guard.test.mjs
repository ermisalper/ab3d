import assert from "node:assert/strict";
import test from "node:test";
import "./helpers/offline-network-guard.mjs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import tls from "node:tls";
import dgram from "node:dgram";

test("unmocked fetch is blocked before any provider connection without leaking input", async () => {
  await assert.rejects(fetch("https://offline.example.test/private?synthetic=do-not-log"), error => {
    assert.match(error.message, /OFFLINE_NETWORK_BLOCKED/);
    assert.doesNotMatch(error.message, /example|synthetic|do-not-log/);
    return true;
  });
});

test("HTTP, HTTPS, raw sockets, TLS and datagrams cannot bypass the offline fixtures", () => {
  for (const connect of [() => http.request("http://offline.example.test"),
    () => https.get("https://offline.example.test"), () => net.connect(443, "offline.example.test"),
    () => new net.Socket().connect(443, "offline.example.test"),
    () => tls.connect(443, "offline.example.test"), () => dgram.createSocket("udp4")]) {
    assert.throws(connect, /OFFLINE_NETWORK_BLOCKED/);
  }
});

test("explicit in-memory provider fixtures remain usable and restore the closed default", async () => {
  const closedFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ offline: true });
    assert.deepEqual(await (await fetch("https://offline.example.test")).json(), { offline: true });
  } finally { globalThis.fetch = closedFetch; }
  await assert.rejects(fetch("https://offline.example.test"), /OFFLINE_NETWORK_BLOCKED/);
});
