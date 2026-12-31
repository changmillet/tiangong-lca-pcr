import fs from "node:fs";
import path from "node:path";
import { parseHTML } from "linkedom";
import { isUnknownRecord } from "../../pcr-core/src/types.ts";
import type { Download, SiteManifest } from "../lib/types.ts";
import {
  buildPageVerificationLookups,
  verifyExportedPage,
  type PageVerificationContext,
} from "./verify-exported-page.ts";

interface WorkerInit {
  app: string;
  out: string;
  origin: string;
  manifest: SiteManifest;
  downloads: Download[];
  hasRawManifest: boolean;
  rawEntries: string[];
}

if (!process.send) throw new Error("Page verification worker requires IPC");
let context: PageVerificationContext | undefined;
let stopping = false;
process.once("disconnect", () => {
  if (!stopping) process.exit(1);
});
process.on("message", (message: unknown) => {
  if (!isUnknownRecord(message)) throw new Error("Malformed page verification message");
  if (message.type === "initialize") {
    const init = message.context as WorkerInit;
    const parsed = new Map<string, Document>();
    const fileFor = (url: string) =>
      path.join(init.out, decodeURIComponent(new URL(url, init.origin).pathname), "index.html");
    const readPage = (url: string): Document => {
      const cached = parsed.get(url);
      if (cached) return cached;
      const file = fileFor(url);
      if (!fs.existsSync(file)) throw new Error("Missing exported page " + url);
      if (parsed.size >= 8) parsed.clear();
      const doc = parseHTML(fs.readFileSync(file, "utf8")).document;
      parsed.set(url, doc);
      return doc;
    };
    context = {
      app: init.app,
      out: init.out,
      origin: init.origin,
      manifest: init.manifest,
      ...buildPageVerificationLookups(init.manifest, init.downloads),
      hasRawManifest: init.hasRawManifest,
      rawEntries: new Set(init.rawEntries),
      parsed,
      readPage,
      fileFor,
    };
    process.send!({ type: "ready", pid: process.pid });
    return;
  }
  if (message.type === "stop") {
    stopping = true;
    process.disconnect();
    return;
  }
  if (!context || message.type !== "batch" || !Array.isArray(message.indices)) {
    throw new Error("Invalid page verification task");
  }
  for (const index of message.indices as number[]) {
    const page = context.manifest.pages[index]!;
    try {
      verifyExportedPage(page, context);
    } catch (error) {
      if (process.connected) {
        process.send!({
          type: "failure",
          index,
          error: {
            name: error instanceof Error ? error.name : "Error",
            message: error instanceof Error ? error.message : String(error),
          },
        });
      }
      return;
    }
  }
  if (process.connected) process.send!({ type: "done" });
});
