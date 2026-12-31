import { fork, type ChildProcess } from "node:child_process";
import { isUnknownRecord } from "../../pcr-core/src/types.ts";
import type { Download } from "../lib/types.ts";
import { buildNodeOptions } from "./build-storage.ts";
import { verifyExportedPage, type PageVerificationContext } from "./verify-exported-page.ts";
import type { SourceVerifyWorkerCount } from "./verify-source-pool.ts";

export interface PageVerificationRun extends PageVerificationContext {
  readonly downloads: readonly Download[];
}

interface WorkerState {
  readonly child: ChildProcess;
  readonly indices: number[];
  readonly joined: Promise<number | null>;
  ready: boolean;
  done: boolean;
  closed: boolean;
  failure?: { index: number; error: Error };
}

export async function verifyExportedPages(
  context: PageVerificationRun,
  workers: SourceVerifyWorkerCount,
  createChild: typeof fork = fork,
): Promise<void> {
  const total = context.manifest.pages.length;
  if (workers === 1 || total <= 1) {
    for (const page of context.manifest.pages) verifyExportedPage(page, context);
    return;
  }
  const workerCount = Math.min(workers, total);
  const workerFile = new URL(
    import.meta.url.endsWith(".js") ? "./verify-page-worker.js" : "./verify-page-worker.ts",
    import.meta.url,
  );
  const batches: number[][] = Array.from({ length: workerCount }, () => []);
  for (let i = 0; i < total; i++) batches[i % workerCount]!.push(i);
  const childHeapMb = workerCount >= 5 ? 512 : workerCount > 2 ? 1024 : 2048;
  const states: WorkerState[] = [];
  let ending = false;
  let infraError: Error | undefined;
  let wake: (() => void) | undefined;
  const notify = () => {
    const fn = wake;
    wake = undefined;
    fn?.();
  };
  try {
    const initContext = {
      app: context.app,
      out: context.out,
      origin: context.origin,
      manifest: context.manifest,
      downloads: [...context.downloads],
      hasRawManifest: context.hasRawManifest,
      rawEntries: [...context.rawEntries],
    };
    for (let i = 0; i < workerCount; i++) {
      const child = createChild(workerFile, [], {
        serialization: "advanced",
        stdio: ["ignore", "inherit", "inherit", "ipc"],
        env: { ...process.env, NODE_OPTIONS: buildNodeOptions(process.env.NODE_OPTIONS) },
        execArgv: [...process.execArgv, `--max-old-space-size=${childHeapMb}`],
      });
      const state: WorkerState = {
        child,
        indices: batches[i]!,
        ready: false,
        done: false,
        closed: false,
        joined: new Promise((resolve) =>
          child.once("close", (code) => {
            state.closed = true;
            if (!ending) {
              infraError ??= new Error("Page verification worker closed unexpectedly: " + code);
              notify();
            }
            resolve(code);
          }),
        ),
      };
      child.on("error", (error) => {
        infraError ??= error;
        notify();
      });
      child.on("message", (message: unknown) => {
        if (!isUnknownRecord(message)) {
          infraError ??= new Error("Malformed page verification message");
        } else if (message.type === "ready" && message.pid === child.pid) {
          state.ready = true;
          child.send({ type: "batch", indices: state.indices }, (error) => {
            if (error) {
              infraError ??= error;
              notify();
            }
          });
        } else if (message.type === "done") {
          state.done = true;
        } else if (message.type === "failure" && typeof message.index === "number" && isUnknownRecord(message.error)) {
          const error = new Error(String(message.error.message ?? "Page verification failed"));
          error.name = String(message.error.name ?? "Error");
          state.failure = { index: message.index, error };
          state.done = true;
        } else {
          infraError ??= new Error("Unexpected page verification worker message");
        }
        notify();
      });
      states.push(state);
      child.send({ type: "initialize", context: initContext }, (error) => {
        if (error) {
          infraError ??= error;
          notify();
        }
      });
    }
    while (!infraError && states.some((state) => !state.done)) {
      await new Promise<void>((resolve) => {
        wake = resolve;
      });
    }
    if (infraError) throw infraError;
    const failures = states
      .map((state) => state.failure)
      .filter((item): item is { index: number; error: Error } => item !== undefined)
      .sort((a, b) => a.index - b.index);
    if (failures.length) throw failures[0]!.error;
    ending = true;
    for (const state of states) {
      if (!state.closed && state.child.connected) state.child.send({ type: "stop" });
    }
    const codes = await Promise.all(states.map((state) => state.joined));
    if (codes.some((code) => code !== 0)) throw new Error("Page verification worker failed during shutdown");
    console.log(JSON.stringify({ event: "exported-page-verification", pages: total, workers: workerCount }));
  } finally {
    ending = true;
    for (const state of states) if (!state.closed) state.child.kill("SIGTERM");
    await Promise.all(states.map((state) => state.joined));
  }
}
