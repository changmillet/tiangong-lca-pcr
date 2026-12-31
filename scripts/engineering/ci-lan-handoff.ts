import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  closeSync,
  createReadStream,
  createWriteStream,
  existsSync,
  fstatSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readdirSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SHA256_RE = /^[a-f0-9]{64}$/u;
const DEFAULT_SOCKET = '/ci-cache/build.sock';
const DEFAULT_TIMEOUT_MS = 120_000;
const ARCHIVE_BASENAME = '.tg-lan-handoff.tar';
const TAR_BLOCK_BYTES = 512;
const MAX_TAR_META_BYTES = 1024 * 1024;
export const MAX_BLOB_BYTES = 1_610_612_736; // 1.5 GiB (aligned with LAN buildcache limit)

const PRODUCT_EXACT_NAMES = new Set([
  'release.json',
  'SHA256SUMS',
  'web-build-handoff.json',
  'web-build.log',
  'web-seo.json',
  'web-build-acceptance.json',
]);
const PRODUCT_SUFFIXES = ['.tgz', '.tar.gz', '.sqlite', '.sqlite.json'] as const;

export function isSha256(value: string): boolean {
  return SHA256_RE.test(value);
}

export function selectProductEntries(sourceDir: string): string[] {
  return readdirSync(sourceDir)
    .filter(
      (name) =>
        PRODUCT_EXACT_NAMES.has(name) ||
        PRODUCT_SUFFIXES.some((suffix) => name.endsWith(suffix)),
    )
    .sort();
}

export function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

function safeRm(targetPath: string): void {
  try {
    rmSync(targetPath, { recursive: true, force: true });
  } catch {
    // Cleanup failures must never break fail-closed handoff steps.
  }
}

function readExactBytes(fd: number, buf: Buffer, offset: number): number {
  let total = 0;
  while (total < buf.length) {
    const n = readSync(fd, buf, total, buf.length - total, offset + total);
    if (n <= 0) break;
    total += n;
  }
  return total;
}

function parseTarSize(field: Buffer): number {
  if ((field[0]! & 0x80) !== 0) {
    let value = 0;
    for (let i = 1; i < field.length; i += 1) {
      value = value * 256 + field[i]!;
    }
    return value;
  }
  const raw = field.toString('ascii').replace(/\0.*$/u, '').trim();
  if (!raw) return 0;
  if (!/^[0-7]+$/u.test(raw)) {
    throw new Error(`Invalid tar octal size: ${raw}`);
  }
  return Number.parseInt(raw, 8);
}

function verifyTarChecksum(header: Buffer): void {
  const raw = header.subarray(148, 156).toString('ascii').replace(/\0.*$/u, '').trim();
  if (!/^[0-7]+$/u.test(raw)) {
    throw new Error('Invalid tar header checksum field');
  }
  const expected = Number.parseInt(raw, 8);
  let actual = 0;
  for (let i = 0; i < TAR_BLOCK_BYTES; i += 1) {
    actual += i >= 148 && i < 156 ? 0x20 : header[i]!;
  }
  if (actual !== expected) {
    throw new Error('Tar header checksum mismatch');
  }
}

function parsePaxRecords(payload: Buffer): { path?: string; size?: number } {
  const out: { path?: string; size?: number } = {};
  let pos = 0;
  while (pos < payload.length) {
    const spaceIdx = payload.indexOf(0x20, pos);
    if (spaceIdx <= pos) throw new Error('Malformed PAX header record');
    const lenToken = payload.subarray(pos, spaceIdx).toString('ascii');
    if (!/^[0-9]+$/u.test(lenToken)) throw new Error('Malformed PAX header length');
    const recLen = Number.parseInt(lenToken, 10);
    if (!Number.isSafeInteger(recLen) || recLen <= spaceIdx - pos + 1 || pos + recLen > payload.length) {
      throw new Error('Invalid PAX header length');
    }
    const endIdx = payload[pos + recLen - 1] === 0x0a ? pos + recLen - 1 : pos + recLen;
    const body = payload.subarray(spaceIdx + 1, endIdx).toString('utf8');
    const eqIdx = body.indexOf('=');
    if (eqIdx > 0) {
      const key = body.slice(0, eqIdx);
      const val = body.slice(eqIdx + 1);
      if (key === 'linkpath') throw new Error('PAX linkpath is not permitted');
      if (key === 'path') out.path = val;
      if (key === 'size') {
        const parsed = Number(val);
        if (!Number.isSafeInteger(parsed) || parsed < 0) {
          throw new Error('Invalid PAX size');
        }
        out.size = parsed;
      }
    }
    pos += recLen;
  }
  return out;
}

const MAX_TAR_ENTRIES = 200_000;
const MAX_TAR_PATH_LENGTH = 4096;

function assertSafeTarEntryPath(entryPath: string): void {
  if (!entryPath || entryPath.includes('\0') || entryPath.length > MAX_TAR_PATH_LENGTH) {
    throw new Error('Empty, NUL, or oversized tar entry path');
  }
  if (entryPath.startsWith('/') || entryPath.startsWith('\\') || /^[a-zA-Z]:/u.test(entryPath)) {
    throw new Error(`Unsafe absolute tar entry path: ${entryPath}`);
  }
  const parts = entryPath.split(/[/\\]/u);
  if (parts.some((segment) => segment === '..')) {
    throw new Error(`Unsafe parent traversal in tar entry path: ${entryPath}`);
  }
}

export function validateTarArchive(
  tarPath: string,
  maxExtractBytes: number = MAX_BLOB_BYTES,
  maxEntries: number = MAX_TAR_ENTRIES,
): void {
  const fd = openSync(tarPath, 'r');
  try {
    const fileSize = fstatSync(fd).size;
    const header = Buffer.alloc(TAR_BLOCK_BYTES);
    let offset = 0;
    let totalBytes = 0;
    let entryCount = 0;
    const seenFiles = new Set<string>();
    let nextPax: { path?: string; size?: number } = {};
    let globalPax: { path?: string; size?: number } = {};
    let gnuLongName: string | undefined;

    while (offset + TAR_BLOCK_BYTES <= fileSize) {
      const n = readExactBytes(fd, header, offset);
      if (n < TAR_BLOCK_BYTES) break;
      if (header.every((b) => b === 0)) break;

      verifyTarChecksum(header);
      const typeflag = String.fromCharCode(header[156]!);
      const headerSize = parseTarSize(header.subarray(124, 136));
      const rawName = header.subarray(0, 100).toString('utf8').replace(/\0.*$/u, '');
      const rawPrefix = header.subarray(345, 500).toString('utf8').replace(/\0.*$/u, '');
      const defaultPath = rawPrefix ? `${rawPrefix}/${rawName}` : rawName;
      const dataOffset = offset + TAR_BLOCK_BYTES;

      if (typeflag === 'x' || typeflag === 'g') {
        if (headerSize > MAX_TAR_META_BYTES || dataOffset + headerSize > fileSize) {
          throw new Error('Oversized or truncated PAX metadata');
        }
        const metaBuf = Buffer.alloc(headerSize);
        if (readExactBytes(fd, metaBuf, dataOffset) !== headerSize) {
          throw new Error('Truncated PAX metadata');
        }
        const parsed = parsePaxRecords(metaBuf);
        if (typeflag === 'x') nextPax = { ...nextPax, ...parsed };
        else globalPax = { ...globalPax, ...parsed };
        offset = dataOffset + Math.ceil(headerSize / TAR_BLOCK_BYTES) * TAR_BLOCK_BYTES;
        continue;
      }

      if (typeflag === 'L') {
        if (headerSize > MAX_TAR_META_BYTES || dataOffset + headerSize > fileSize) {
          throw new Error('Oversized or truncated GNU LongName');
        }
        const nameBuf = Buffer.alloc(headerSize);
        if (readExactBytes(fd, nameBuf, dataOffset) !== headerSize) {
          throw new Error('Truncated GNU LongName');
        }
        gnuLongName = nameBuf.toString('utf8').replace(/\0+$/u, '');
        offset = dataOffset + Math.ceil(headerSize / TAR_BLOCK_BYTES) * TAR_BLOCK_BYTES;
        continue;
      }

      if (typeflag !== '0' && typeflag !== '\0' && typeflag !== '5') {
        throw new Error(`Unsupported tar member type: ${typeflag}`);
      }

      const effectivePath = nextPax.path ?? gnuLongName ?? globalPax.path ?? defaultPath;
      const effectiveSize = nextPax.size ?? globalPax.size ?? headerSize;
      nextPax = {};
      gnuLongName = undefined;

      assertSafeTarEntryPath(effectivePath);
      if (typeflag === '0' || typeflag === '\0') {
        const normalized = effectivePath.replace(/^\.\//u, '');
        if (seenFiles.has(normalized)) {
          throw new Error(`Duplicate tar file member: ${effectivePath}`);
        }
        seenFiles.add(normalized);
      }
      const paddedSize = Math.ceil(effectiveSize / TAR_BLOCK_BYTES) * TAR_BLOCK_BYTES;
      if (effectiveSize < 0 || dataOffset + paddedSize > fileSize) {
        throw new Error(`Truncated tar payload for ${effectivePath}`);
      }
      totalBytes += effectiveSize;
      if (totalBytes > maxExtractBytes) {
        throw new Error(`Tar extracted size ${String(totalBytes)} exceeds limit ${String(maxExtractBytes)}`);
      }
      entryCount += 1;
      if (entryCount > maxEntries) {
        throw new Error(`Tar entry count exceeds limit ${String(maxEntries)}`);
      }
      offset = dataOffset + paddedSize;
    }

    if (entryCount === 0) {
      throw new Error('Tar archive contains no entries');
    }
  } finally {
    closeSync(fd);
  }
}

export function packDirectoryToTar(
  sourceDir: string,
  tarPath: string,
  entries?: readonly string[],
): void {
  const absSource = path.resolve(sourceDir);
  const absTar = path.resolve(tarPath);
  const targets = entries && entries.length > 0 ? [...entries] : ['.'];
  const res = spawnSync('tar', ['-cf', absTar, ...targets], {
    cwd: absSource,
    encoding: 'utf8',
  });
  if (res.error !== undefined) throw res.error;
  if (res.status !== 0) {
    throw new Error(`tar create failed (${String(res.status)}): ${res.stderr.trim()}`);
  }
}

export function extractTarInDirectory(destDir: string, tarRelativePath: string): void {
  const absDest = path.resolve(destDir);
  const res = spawnSync('tar', ['-xf', tarRelativePath], {
    cwd: absDest,
    encoding: 'utf8',
  });
  if (res.error !== undefined) throw res.error;
  if (res.status !== 0) {
    throw new Error(`tar extract failed (${String(res.status)}): ${res.stderr.trim()}`);
  }
}

export function putBlobToUnixSocket(
  socketPath: string,
  digest: string,
  filePath: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<boolean> {
  if (!isSha256(digest) || !existsSync(socketPath)) return Promise.resolve(false);
  const size = statSync(filePath).size;
  if (size > MAX_BLOB_BYTES) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    let src: ReturnType<typeof createReadStream> | undefined;
    const req = http.request(
      {
        socketPath,
        method: 'PUT',
        path: `/${digest}`,
        headers: { 'Content-Length': String(size), Connection: 'close' },
        agent: false,
        timeout: timeoutMs,
      },
      (res) => {
        res.resume();
        const code = res.statusCode ?? 0;
        finish(code === 200 || code === 201 || code === 204);
      },
    );
    const deadlineTimer = setTimeout(() => {
      src?.destroy();
      req.destroy();
      finish(false);
    }, timeoutMs);
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(deadlineTimer);
      resolve(ok);
    };
    req.on('timeout', () => {
      src?.destroy();
      req.destroy();
      finish(false);
    });
    req.on('error', () => {
      src?.destroy();
      finish(false);
    });
    src = createReadStream(filePath);
    src.on('error', () => {
      req.destroy();
      finish(false);
    });
    src.pipe(req);
  });
}

function fetchVerifiedHttpRequest(
  requestOptions: http.RequestOptions,
  expectedSha: string,
  destPath: string,
  timeoutMs: number,
  maxBytes: number,
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    let activeRes: http.IncomingMessage | undefined;
    let activeOut: ReturnType<typeof createWriteStream> | undefined;
    let req: http.ClientRequest | undefined;

    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      clearTimeout(deadlineTimer);
      if (!ok) {
        activeRes?.destroy();
        activeOut?.destroy();
        req?.destroy();
        safeRm(destPath);
      }
      resolve(ok);
    };

    const deadlineTimer = setTimeout(() => {
      finish(false);
    }, timeoutMs);

    try {
      req = http.request(
        {
          ...requestOptions,
          agent: false,
          timeout: timeoutMs,
        },
        (res) => {
          activeRes = res;
          if (res.statusCode !== 200) {
            res.resume();
            finish(false);
            return;
          }
          const rawLen = res.headers['content-length'];
          let expectedLength: number | null = null;
          if (typeof rawLen === 'string') {
            if (!/^[0-9]+$/u.test(rawLen)) {
              res.resume();
              finish(false);
              return;
            }
            expectedLength = Number(rawLen);
            if (!Number.isSafeInteger(expectedLength) || expectedLength > maxBytes) {
              res.resume();
              finish(false);
              return;
            }
          }

          const hash = createHash('sha256');
          const out = createWriteStream(destPath);
          activeOut = out;
          let bytesReceived = 0;

          res.on('data', (chunk: Buffer) => {
            bytesReceived += chunk.length;
            if (
              bytesReceived > maxBytes ||
              (expectedLength !== null && bytesReceived > expectedLength)
            ) {
              finish(false);
              return;
            }
            hash.update(chunk);
          });
          res.on('aborted', () => finish(false));
          res.on('error', () => finish(false));
          out.on('error', () => finish(false));
          out.on('finish', () => {
            if (!res.complete) {
              finish(false);
              return;
            }
            if (expectedLength !== null && bytesReceived !== expectedLength) {
              finish(false);
              return;
            }
            finish(hash.digest('hex') === expectedSha);
          });
          res.pipe(out);
        },
      );
    } catch {
      finish(false);
      return;
    }

    req.on('timeout', () => finish(false));
    req.on('error', () => finish(false));
    req.end();
  });
}

export function fetchBlobFromUnixSocket(
  socketPath: string,
  expectedSha: string,
  destPath: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  maxBytes: number = MAX_BLOB_BYTES,
): Promise<boolean> {
  if (!isSha256(expectedSha) || !existsSync(socketPath)) return Promise.resolve(false);
  return fetchVerifiedHttpRequest(
    {
      socketPath,
      method: 'GET',
      path: `/${expectedSha}`,
      headers: { Connection: 'close' },
    },
    expectedSha,
    destPath,
    timeoutMs,
    maxBytes,
  );
}

export function fetchBlobViaHttpProxy(
  proxyUrl: string,
  expectedSha: string,
  destPath: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
  maxBytes: number = MAX_BLOB_BYTES,
): Promise<boolean> {
  if (!isSha256(expectedSha) || !proxyUrl) return Promise.resolve(false);
  let parsed: URL;
  try {
    parsed = new URL(proxyUrl);
  } catch {
    return Promise.resolve(false);
  }
  if (parsed.protocol !== 'http:' || !parsed.hostname) return Promise.resolve(false);
  const port = parsed.port ? Number(parsed.port) : 80;
  // agent: false bypasses Node 24 NODE_USE_ENV_PROXY globalAgent authority rewriting so
  // explicit proxy-form requests to 10.0.2.100:3128 with Host: tg-buildcache.local succeed.
  return fetchVerifiedHttpRequest(
    {
      host: parsed.hostname,
      port,
      method: 'GET',
      path: `http://tg-buildcache.local/blobs/${expectedSha}`,
      headers: { Host: 'tg-buildcache.local', Connection: 'close' },
    },
    expectedSha,
    destPath,
    timeoutMs,
    maxBytes,
  );
}

export async function publishLanHandoff(options: {
  sourceDir: string;
  stageDir: string;
  socketPath?: string;
  productOnly?: boolean;
  timeoutMs?: number;
}): Promise<{ published: boolean; sha256: string; bytes: number }> {
  const sock = options.socketPath ?? DEFAULT_SOCKET;
  if (!existsSync(sock)) return { published: false, sha256: '', bytes: 0 };
  let tarPath = '';
  try {
    mkdirSync(options.stageDir, { recursive: true });
    tarPath = path.join(options.stageDir, ARCHIVE_BASENAME);
    const entries = options.productOnly ? selectProductEntries(options.sourceDir) : undefined;
    if (options.productOnly && (!entries || entries.length === 0)) {
      return { published: false, sha256: '', bytes: 0 };
    }
    packDirectoryToTar(options.sourceDir, tarPath, entries);
    const bytes = statSync(tarPath).size;
    const digest = await sha256File(tarPath);
    const ok = await putBlobToUnixSocket(sock, digest, tarPath, options.timeoutMs);
    return { published: ok, sha256: ok ? digest : '', bytes: ok ? bytes : 0 };
  } catch {
    return { published: false, sha256: '', bytes: 0 };
  } finally {
    if (tarPath) safeRm(tarPath);
  }
}

export async function restoreLanHandoff(options: {
  sha256: string;
  destDir: string;
  socketPath?: string;
  proxyUrl?: string;
  timeoutMs?: number;
  maxBytes?: number;
  renameFn?: (oldPath: string, newPath: string) => void;
}): Promise<{ hit: boolean; transport: 'unix' | 'proxy' | 'none'; bytes: number }> {
  if (!isSha256(options.sha256)) return { hit: false, transport: 'none', bytes: 0 };
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes ?? MAX_BLOB_BYTES;
  const doRename = options.renameFn ?? renameSync;
  const deadlineMs = performance.now() + timeoutMs;
  const remainingMs = (): number => Math.ceil(deadlineMs - performance.now());
  let tmpRoot = '';
  let preserveTmpRoot = false;
  try {
    const absDest = path.resolve(options.destDir);
    const parentDir = path.dirname(absDest);
    mkdirSync(parentDir, { recursive: true });
    tmpRoot = mkdtempSync(path.join(parentDir, '.tg-lan-restore-'));
    const tarPath = path.join(tmpRoot, ARCHIVE_BASENAME);
    const extractDir = path.join(tmpRoot, 'extracted');

    let transport: 'unix' | 'proxy' | 'none' = 'none';
    const sock = options.socketPath ?? '';
    if (sock && existsSync(sock)) {
      const rem = remainingMs();
      if (rem > 0) {
        const ok = await fetchBlobFromUnixSocket(sock, options.sha256, tarPath, rem, maxBytes);
        if (ok) transport = 'unix';
      }
    }
    if (transport === 'none' && options.proxyUrl) {
      const rem = remainingMs();
      if (rem > 0) {
        const ok = await fetchBlobViaHttpProxy(
          options.proxyUrl,
          options.sha256,
          tarPath,
          rem,
          maxBytes,
        );
        if (ok) transport = 'proxy';
      }
    }
    if (transport === 'none') return { hit: false, transport: 'none', bytes: 0 };

    validateTarArchive(tarPath, maxBytes);
    const bytes = statSync(tarPath).size;
    mkdirSync(extractDir, { recursive: true });
    extractTarInDirectory(extractDir, `../${ARCHIVE_BASENAME}`);

    if (existsSync(absDest)) {
      const backupDir = path.join(tmpRoot, 'prev');
      doRename(absDest, backupDir);
      try {
        doRename(extractDir, absDest);
      } catch (err) {
        try {
          doRename(backupDir, absDest);
        } catch (rollbackErr) {
          preserveTmpRoot = true;
          throw new Error(
            `Swap and rollback both failed; original directory preserved at ${backupDir}: ${
              rollbackErr instanceof Error ? rollbackErr.message : String(rollbackErr)
            }`,
          );
        }
        throw err;
      }
    } else {
      doRename(extractDir, absDest);
    }
    return { hit: true, transport, bytes };
  } catch (err) {
    if (preserveTmpRoot) throw err;
    return { hit: false, transport: 'none', bytes: 0 };
  } finally {
    if (tmpRoot && !preserveTmpRoot) safeRm(tmpRoot);
  }
}

function writeGithubOutput(lines: readonly string[], outputFile?: string): void {
  const target = outputFile ?? process.env['GITHUB_OUTPUT'];
  if (!target) return;
  appendFileSync(target, `${lines.join('\n')}\n`, 'utf8');
}

export async function runCli(
  argv: readonly string[],
  env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<number> {
  const cmd = argv[0];
  let dir = '';
  let sha = '';
  let socketPath = env['TG_BUILDCACHE_SOCK'] || DEFAULT_SOCKET;
  let proxyUrl = env['HTTP_PROXY'] || env['http_proxy'] || '';
  let outputName = 'blob_sha256';
  let productOnly = false;
  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir') dir = argv[++i] ?? '';
    else if (arg === '--sha') sha = argv[++i] ?? '';
    else if (arg === '--socket') socketPath = argv[++i] ?? '';
    else if (arg === '--proxy') proxyUrl = argv[++i] ?? '';
    else if (arg === '--output-name') outputName = argv[++i] ?? outputName;
    else if (arg === '--product-only') productOnly = true;
  }

  if (cmd === 'put' && dir) {
    const stageDir = path.join(env['RUNNER_TEMP'] || path.dirname(path.resolve(dir)), 'lan-handoff-stage');
    const res = await publishLanHandoff({ sourceDir: dir, stageDir, socketPath, productOnly });
    writeGithubOutput([`${outputName}=${res.sha256}`, `bytes=${String(res.bytes)}`], env['GITHUB_OUTPUT']);
    process.stdout.write(`${JSON.stringify(res)}\n`);
    return 0;
  }
  if (cmd === 'get' && dir) {
    const res = await restoreLanHandoff({ sha256: sha, destDir: dir, socketPath, proxyUrl });
    writeGithubOutput(
      [`hit=${String(res.hit)}`, `transport=${res.transport}`, `bytes=${String(res.bytes)}`],
      env['GITHUB_OUTPUT'],
    );
    const telemetry = {
      ...res,
      sha256: sha,
      run_id: env['GITHUB_RUN_ID'] ?? '',
      run_attempt: env['GITHUB_RUN_ATTEMPT'] ?? '',
    };
    process.stdout.write(`${JSON.stringify(telemetry)}\n`);
    return 0;
  }
  return 2;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  void runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
