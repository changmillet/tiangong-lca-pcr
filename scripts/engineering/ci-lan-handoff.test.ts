import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  isSha256,
  publishLanHandoff,
  restoreLanHandoff,
  runCli,
  selectProductEntries,
  validateTarArchive,
} from './ci-lan-handoff.ts';

function buildTarHeader(options: {
  name: string;
  size: number;
  typeflag: string;
  prefix?: string;
}): Buffer {
  const header = Buffer.alloc(512, 0);
  header.write(options.name, 0, Math.min(options.name.length, 100), 'utf8');
  header.write('0000644\0', 100, 8, 'ascii');
  header.write('0000000\0', 108, 8, 'ascii');
  header.write('0000000\0', 116, 8, 'ascii');
  header.write(`${options.size.toString(8).padStart(11, '0')}\0`, 124, 12, 'ascii');
  header.write('00000000000\0', 136, 12, 'ascii');
  header.fill(0x20, 148, 156);
  header.write(options.typeflag, 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii');
  header.write('00', 263, 2, 'ascii');
  if (options.prefix) {
    header.write(options.prefix, 345, Math.min(options.prefix.length, 155), 'utf8');
  }
  let sum = 0;
  for (let i = 0; i < 512; i += 1) sum += header[i]!;
  header.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
  return header;
}

function buildRawTar(
  entries: readonly { name: string; typeflag: string; body?: Buffer; prefix?: string }[],
): Buffer {
  const parts: Buffer[] = [];
  for (const entry of entries) {
    const body = entry.body ?? Buffer.alloc(0);
    parts.push(
      buildTarHeader({
        name: entry.name,
        size: body.length,
        typeflag: entry.typeflag,
        ...(entry.prefix ? { prefix: entry.prefix } : {}),
      }),
    );
    if (body.length > 0) {
      parts.push(body);
      const rem = body.length % 512;
      if (rem !== 0) parts.push(Buffer.alloc(512 - rem, 0));
    }
  }
  parts.push(Buffer.alloc(1024, 0));
  return Buffer.concat(parts);
}

function createBlobStoreServer(tamper = false): {
  server: http.Server;
  blobs: Map<string, Buffer>;
} {
  const blobs = new Map<string, Buffer>();
  const server = http.createServer((req, res) => {
    const url = req.url ?? '';
    const m =
      /^\/(?:blobs\/)?([a-f0-9]{64})$/u.exec(url) ??
      /^http:\/\/tg-buildcache\.local\/blobs\/([a-f0-9]{64})$/u.exec(url);
    if (!m) {
      res.statusCode = 400;
      res.end();
      return;
    }
    const sha = m[1]!;
    if (req.method === 'PUT') {
      const chunks: Buffer[] = [];
      req.on('data', (c: Buffer) => chunks.push(c));
      req.on('end', () => {
        const body = Buffer.concat(chunks);
        const actual = createHash('sha256').update(body).digest('hex');
        if (actual !== sha) {
          res.statusCode = 400;
          res.end();
          return;
        }
        blobs.set(sha, body);
        res.statusCode = 201;
        res.end();
      });
      return;
    }
    if (req.method === 'GET') {
      const payload = blobs.get(sha);
      if (!payload) {
        res.statusCode = 404;
        res.end();
        return;
      }
      res.statusCode = 200;
      const out = tamper
        ? Buffer.concat([payload.subarray(0, Math.max(0, payload.length - 1)), Buffer.from('X')])
        : payload;
      res.setHeader('Content-Length', String(out.length));
      res.end(out);
      return;
    }
    res.statusCode = 405;
    res.end();
  });
  return { server, blobs };
}

test('publishLanHandoff and restoreLanHandoff verify exact bytes over unix socket and HTTP proxy', async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pcr-lan-handoff-'));
  const srcDir = path.join(root, 'src');
  const stageDir = path.join(root, 'stage');
  const unixOutDir = path.join(root, 'unix-out');
  const proxyOutDir = path.join(root, 'proxy-out');
  const existingOutDir = path.join(root, 'existing-out');
  const sockPath = path.join(root, 'build.sock');
  const ghOutPut = path.join(root, 'gh-put.out');
  const ghOutGet = path.join(root, 'gh-get.out');
  mkdirSync(srcDir, { recursive: true });
  mkdirSync(existingOutDir, { recursive: true });
  writeFileSync(path.join(existingOutDir, 'stale.txt'), 'old-file');
  writeFileSync(path.join(srcDir, 'release.json'), '{"tag":"v1"}\n');
  writeFileSync(path.join(srcDir, 'SHA256SUMS'), 'abc  pkg.tgz\n');
  writeFileSync(path.join(srcDir, 'pkg.tgz'), 'tarball-bytes');
  writeFileSync(path.join(srcDir, 'ignored.tmp'), 'do-not-include');

  assert.deepEqual(selectProductEntries(srcDir), ['SHA256SUMS', 'pkg.tgz', 'release.json']);
  assert.equal(isSha256('a'.repeat(64)), true);
  assert.equal(isSha256('not-sha'), false);

  const unixMock = createBlobStoreServer(false);
  const proxyMock = createBlobStoreServer(false);
  await new Promise<void>((resolve) => unixMock.server.listen(sockPath, resolve));
  await new Promise<void>((resolve) => proxyMock.server.listen(0, '127.0.0.1', resolve));
  const proxyPort = (proxyMock.server.address() as AddressInfo).port;
  const proxyUrl = `http://127.0.0.1:${String(proxyPort)}`;

  try {
    // 1. CLI put (product-only) + CLI get via unix socket
    const rcPut = await runCli(
      ['put', '--dir', srcDir, '--socket', sockPath, '--output-name', 'product_blob_sha256', '--product-only'],
      { RUNNER_TEMP: stageDir, GITHUB_OUTPUT: ghOutPut },
    );
    assert.equal(rcPut, 0);
    const putLines = readFileSync(ghOutPut, 'utf8').trim().split('\n');
    const sha = putLines[0]?.split('=')[1] ?? '';
    assert.equal(isSha256(sha), true);
    const stored = unixMock.blobs.get(sha);
    assert.ok(stored && stored.length > 0);
    assert.equal(putLines[1], `bytes=${String(stored.length)}`);

    const rcGet = await runCli(
      ['get', '--sha', sha, '--dir', unixOutDir, '--socket', sockPath],
      { GITHUB_OUTPUT: ghOutGet },
    );
    assert.equal(rcGet, 0);
    assert.match(readFileSync(ghOutGet, 'utf8'), new RegExp(`hit=true\\ntransport=unix\\nbytes=${String(stored.length)}`, 'u'));
    assert.equal(readFileSync(path.join(unixOutDir, 'release.json'), 'utf8'), '{"tag":"v1"}\n');
    assert.equal(selectProductEntries(unixOutDir).includes('ignored.tmp'), false);

    // 2. Restore via HTTP proxy when unix socket is absent (mirrors Windows KVM & .131 ARM64 VM)
    proxyMock.blobs.set(sha, stored);
    const proxyRes = await restoreLanHandoff({
      sha256: sha,
      destDir: proxyOutDir,
      socketPath: path.join(root, 'missing.sock'),
      proxyUrl,
    });
    assert.deepEqual(proxyRes, { hit: true, transport: 'proxy', bytes: stored.length });
    assert.equal(readFileSync(path.join(proxyOutDir, 'pkg.tgz'), 'utf8'), 'tarball-bytes');

    // 3. Atomic swap over pre-existing directory removes stale files cleanly
    const swapRes = await restoreLanHandoff({
      sha256: sha,
      destDir: existingOutDir,
      socketPath: sockPath,
    });
    assert.deepEqual(swapRes, { hit: true, transport: 'unix', bytes: stored.length });
    assert.equal(existsSync(path.join(existingOutDir, 'stale.txt')), false);
    assert.equal(readFileSync(path.join(existingOutDir, 'pkg.tgz'), 'utf8'), 'tarball-bytes');

    // 4. Live subprocess with NODE_USE_ENV_PROXY=1 & NO_PROXY omitting proxy IP (Windows KVM regression test)
    const winOutDir = path.join(root, 'win-env-proxy-out');
    const winGhOut = path.join(root, 'win-gh.out');
    const scriptExt = import.meta.url.endsWith('.js') ? '.js' : '.ts';
    const scriptPath = fileURLToPath(new URL(`./ci-lan-handoff${scriptExt}`, import.meta.url));
    const childResult = await new Promise<{ code: number | null; stdout: string; stderr: string }>(
      (resolve) => {
        const child = spawn(
          process.execPath,
          [scriptPath, 'get', '--sha', sha, '--dir', winOutDir, '--socket', path.join(root, 'missing.sock')],
          {
            env: {
              ...process.env,
              NODE_USE_ENV_PROXY: '1',
              HTTP_PROXY: proxyUrl,
              NO_PROXY: 'localhost,::1',
              GITHUB_OUTPUT: winGhOut,
              GITHUB_RUN_ID: '12345',
              GITHUB_RUN_ATTEMPT: '2',
            },
          },
        );
        let stdout = '';
        let stderr = '';
        child.stdout.on('data', (chunk: Buffer) => {
          stdout += chunk.toString('utf8');
        });
        child.stderr.on('data', (chunk: Buffer) => {
          stderr += chunk.toString('utf8');
        });
        child.on('close', (code) => resolve({ code, stdout, stderr }));
      },
    );
    assert.equal(childResult.code, 0, childResult.stderr);
    assert.match(readFileSync(winGhOut, 'utf8'), new RegExp(`hit=true\\ntransport=proxy\\nbytes=${String(stored.length)}`, 'u'));
    assert.deepEqual(JSON.parse(childResult.stdout.trim()), {
      hit: true,
      transport: 'proxy',
      bytes: stored.length,
      sha256: sha,
      run_id: '12345',
      run_attempt: '2',
    });
    assert.equal(readFileSync(path.join(winOutDir, 'release.json'), 'utf8'), '{"tag":"v1"}\n');

    // 5. Full directory publish without product-only
    const fullPub = await publishLanHandoff({ sourceDir: srcDir, stageDir, socketPath: sockPath });
    assert.equal(fullPub.published, true);
    assert.ok(fullPub.bytes > 0);
    assert.notEqual(fullPub.sha256, sha);
  } finally {
    await new Promise<void>((resolve) => unixMock.server.close(() => resolve()));
    await new Promise<void>((resolve) => proxyMock.server.close(() => resolve()));
    rmSync(root, { recursive: true, force: true });
  }
});

test('restoreLanHandoff rejects unsafe tar members, enforces overall deadline and leaves destDir pristine', async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pcr-lan-security-'));
  const proxyMock = createBlobStoreServer(false);
  await new Promise<void>((resolve) => proxyMock.server.listen(0, '127.0.0.1', resolve));
  const proxyPort = (proxyMock.server.address() as AddressInfo).port;
  const proxyUrl = `http://127.0.0.1:${String(proxyPort)}`;

  const storeTar = (buf: Buffer): string => {
    const sha = createHash('sha256').update(buf).digest('hex');
    proxyMock.blobs.set(sha, buf);
    return sha;
  };

  // Slow-drip server that keeps sending 1 byte every 25ms so socket idle timeout would not fire
  const slowServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Length': '10000' });
    const interval = setInterval(() => {
      if (!res.destroyed) res.write('a');
    }, 25);
    res.on('close', () => clearInterval(interval));
  });
  await new Promise<void>((resolve) => slowServer.listen(0, '127.0.0.1', resolve));
  const slowPort = (slowServer.address() as AddressInfo).port;

  // Truncated Content-Length server
  const truncServer = http.createServer((_req, res) => {
    res.writeHead(200, { 'Content-Length': '500' });
    res.write('short');
    res.destroy();
  });
  await new Promise<void>((resolve) => truncServer.listen(0, '127.0.0.1', resolve));
  const truncPort = (truncServer.address() as AddressInfo).port;

  try {
    // Malicious tar cases: traversal, absolute path, Windows drive, symlink, hardlink, PAX linkpath, empty tar
    const badTars: readonly Buffer[] = [
      buildRawTar([{ name: '../escape.txt', typeflag: '0', body: Buffer.from('bad') }]),
      buildRawTar([{ name: '/etc/escape.txt', typeflag: '0', body: Buffer.from('bad') }]),
      buildRawTar([{ name: 'C:\\escape.txt', typeflag: '0', body: Buffer.from('bad') }]),
      buildRawTar([{ name: 'link', typeflag: '2' }]),
      buildRawTar([{ name: 'hard', typeflag: '1' }]),
      buildRawTar([
        { name: 'pax', typeflag: 'x', body: Buffer.from('20 linkpath=/etc/a\n') },
        { name: 'ok.txt', typeflag: '0', body: Buffer.from('hi') },
      ]),
      Buffer.alloc(1024, 0),
    ];

    for (const [idx, buf] of badTars.entries()) {
      const sha = storeTar(buf);
      const destDir = path.join(root, `bad-out-${String(idx)}`);
      const res = await restoreLanHandoff({
        sha256: sha,
        destDir,
        proxyUrl,
      });
      assert.deepEqual(res, { hit: false, transport: 'none', bytes: 0 }, `case ${String(idx)}`);
      assert.equal(existsSync(destDir), false, `destDir must stay absent on failure case ${String(idx)}`);
    }

    // Valid PAX (with size + UTF-8 multi-byte filename) + global PAX + GNU LongName + base-256 tar passes validateTarArchive
    const longPath = 'sub/'.repeat(5) + 'long-file.txt';
    const mkPax = (kv: string): Buffer => {
      const kvBytes = Buffer.byteLength(kv, 'utf8');
      let len = String(kvBytes + 2).length + 1 + kvBytes + 1;
      len = String(len).length + 1 + kvBytes + 1;
      return Buffer.from(`${String(len)} ${kv}\n`, 'utf8');
    };
    const paxRec = Buffer.concat([mkPax(`path=${longPath}`), mkPax('size=9')]);
    const utf8PaxRec = Buffer.concat([mkPax('path=docs/说明.txt'), mkPax('size=4')]);
    const globalPaxRec = mkPax('comment=ok');
    const base256Header = buildTarHeader({ name: 'b256.txt', size: 0, typeflag: '0' });
    base256Header.fill(0, 124, 136);
    base256Header[124] = 0x80;
    base256Header[135] = 4; // size = 4 bytes
    base256Header.fill(0x20, 148, 156);
    let bSum = 0;
    for (let i = 0; i < 512; i += 1) bSum += base256Header[i]!;
    base256Header.write(`${bSum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
    const b256Body = Buffer.alloc(512, 0);
    b256Body.write('test', 0, 'utf8');

    const paxTar = Buffer.concat([
      buildRawTar([
        { name: 'gpax', typeflag: 'g', body: globalPaxRec },
        { name: 'pax', typeflag: 'x', body: paxRec },
        { name: 'fallback', typeflag: '0', body: Buffer.from('hello-pax') },
        { name: 'pax-utf8', typeflag: 'x', body: utf8PaxRec },
        { name: 'fallback-utf8', typeflag: '0', body: Buffer.from('utf8') },
        { name: 'gnu-name', typeflag: 'L', body: Buffer.from('gnu-dir/file.txt\0') },
        { name: 'short', typeflag: '0', body: Buffer.from('hello-gnu') },
      ]).subarray(0, -1024),
      base256Header,
      b256Body,
      Buffer.alloc(1024, 0),
    ]);
    const paxTarFile = path.join(root, 'pax.tar');
    writeFileSync(paxTarFile, paxTar);
    validateTarArchive(paxTarFile, 1024);
    assert.throws(() => validateTarArchive(paxTarFile, 5), /exceeds limit/u);

    // Exact entry counting (must not double-count members)
    const threeEntryTar = path.join(root, 'three-entries.tar');
    writeFileSync(
      threeEntryTar,
      buildRawTar([
        { name: 'a.txt', typeflag: '0', body: Buffer.from('a') },
        { name: 'b.txt', typeflag: '0', body: Buffer.from('b') },
        { name: 'c.txt', typeflag: '0', body: Buffer.from('c') },
      ]),
    );
    validateTarArchive(threeEntryTar, 1024, 3);
    assert.throws(() => validateTarArchive(threeEntryTar, 1024, 2), /Tar entry count exceeds limit 2/u);

    // Duplicate regular file entries reject cleanly
    const dupTarFile = path.join(root, 'dup.tar');
    writeFileSync(
      dupTarFile,
      buildRawTar([
        { name: 'same.txt', typeflag: '0', body: Buffer.from('one') },
        { name: './same.txt', typeflag: '0', body: Buffer.from('two') },
      ]),
    );
    assert.throws(() => validateTarArchive(dupTarFile), /Duplicate tar file member/u);

    // Double-rename rollback failure preserves backup directory instead of deleting both
    const rollbackDest = path.join(root, 'rollback-dest');
    mkdirSync(rollbackDest, { recursive: true });
    writeFileSync(path.join(rollbackDest, 'original.txt'), 'keep-me');
    const okTar = buildRawTar([{ name: 'new.txt', typeflag: '0', body: Buffer.from('new-val') }]);
    const okSha = storeTar(okTar);
    let renameCalls = 0;
    let capturedBackupPath = '';
    await assert.rejects(
      () =>
        restoreLanHandoff({
          sha256: okSha,
          destDir: rollbackDest,
          proxyUrl,
          renameFn: (oldP, newP) => {
            renameCalls += 1;
            if (renameCalls === 1) {
              capturedBackupPath = newP;
              renameSync(oldP, newP);
              return;
            }
            throw new Error(`simulated rename failure #${String(renameCalls)}`);
          },
        }),
      /original directory preserved/u,
    );
    assert.ok(capturedBackupPath && existsSync(path.join(capturedBackupPath, 'original.txt')));
    rmSync(path.dirname(capturedBackupPath), { recursive: true, force: true });

    // Corrupt tar checksum & malformed PAX reject cleanly
    const badCksum = Buffer.from(paxTar.subarray(0, 512));
    badCksum[0] = 0x58;
    const badCksumFile = path.join(root, 'bad-cksum.tar');
    writeFileSync(badCksumFile, Buffer.concat([badCksum, Buffer.alloc(1024, 0)]));
    assert.throws(() => validateTarArchive(badCksumFile), /checksum/u);

    const badPaxFile = path.join(root, 'bad-pax.tar');
    writeFileSync(
      badPaxFile,
      buildRawTar([{ name: 'pax', typeflag: 'x', body: Buffer.from('broken-pax') }]),
    );
    assert.throws(() => validateTarArchive(badPaxFile), /PAX/u);

    // Non-numeric Content-Length fails closed
    const badClServer = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Length': 'not-a-number' });
      res.end('x');
    });
    await new Promise<void>((resolve) => badClServer.listen(0, '127.0.0.1', resolve));
    const badClPort = (badClServer.address() as AddressInfo).port;
    try {
      assert.deepEqual(
        await restoreLanHandoff({
          sha256: 'd'.repeat(64),
          destDir: path.join(root, 'bad-cl-out'),
          proxyUrl: `http://127.0.0.1:${String(badClPort)}`,
        }),
        { hit: false, transport: 'none', bytes: 0 },
      );
    } finally {
      await new Promise<void>((resolve) => badClServer.close(() => resolve()));
    }

    // Slow PUT unix socket aborts via deadline
    const slowPutSock = path.join(root, 'slow-put.sock');
    const slowPutServer = http.createServer((_req, _res) => {
      // intentionally never respond
    });
    await new Promise<void>((resolve) => slowPutServer.listen(slowPutSock, resolve));
    try {
      const slowSrc = path.join(root, 'slow-src');
      mkdirSync(slowSrc, { recursive: true });
      writeFileSync(path.join(slowSrc, 'f.txt'), 'data');
      const pubTimeout = await publishLanHandoff({
        sourceDir: slowSrc,
        stageDir: path.join(root, 'slow-stage'),
        socketPath: slowPutSock,
        timeoutMs: 80,
      });
      assert.deepEqual(pubTimeout, { published: false, sha256: '', bytes: 0 });
    } finally {
      await new Promise<void>((resolve) => slowPutServer.close(() => resolve()));
    }

    // Overall transfer deadline aborts slow-drip server
    const slowOut = path.join(root, 'slow-out');
    const startedAt = Date.now();
    const slowRes = await restoreLanHandoff({
      sha256: 'b'.repeat(64),
      destDir: slowOut,
      proxyUrl: `http://127.0.0.1:${String(slowPort)}`,
      timeoutMs: 120,
    });
    const elapsedMs = Date.now() - startedAt;
    assert.deepEqual(slowRes, { hit: false, transport: 'none', bytes: 0 });
    assert.ok(elapsedMs < 2000, `deadline took too long: ${String(elapsedMs)}ms`);
    assert.equal(existsSync(slowOut), false);

    // Truncated response fails closed without polluting destDir
    const truncOut = path.join(root, 'trunc-out');
    const truncRes = await restoreLanHandoff({
      sha256: 'c'.repeat(64),
      destDir: truncOut,
      proxyUrl: `http://127.0.0.1:${String(truncPort)}`,
    });
    assert.deepEqual(truncRes, { hit: false, transport: 'none', bytes: 0 });
    assert.equal(existsSync(truncOut), false);

    // Oversized Content-Length fails closed via maxBytes
    const validTar = buildRawTar([{ name: 'big.txt', typeflag: '0', body: Buffer.alloc(64, 0x61) }]);
    const validSha = storeTar(validTar);
    const maxOut = path.join(root, 'max-out');
    assert.deepEqual(
      await restoreLanHandoff({ sha256: validSha, destDir: maxOut, proxyUrl, maxBytes: 100 }),
      { hit: false, transport: 'none', bytes: 0 },
    );
    assert.equal(existsSync(maxOut), false);
  } finally {
    await new Promise<void>((resolve) => proxyMock.server.close(() => resolve()));
    await new Promise<void>((resolve) => slowServer.close(() => resolve()));
    await new Promise<void>((resolve) => truncServer.close(() => resolve()));
    rmSync(root, { recursive: true, force: true });
  }
});

test('restoreLanHandoff fails closed on tampered bytes, 404 miss, invalid inputs, and unreachable endpoints', async () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pcr-lan-failclosed-'));
  const srcDir = path.join(root, 'src');
  const stageDir = path.join(root, 'stage');
  const outDir = path.join(root, 'out');
  const emptyDir = path.join(root, 'empty');
  const sockPath = path.join(root, 'tamper.sock');
  mkdirSync(srcDir, { recursive: true });
  mkdirSync(emptyDir, { recursive: true });
  writeFileSync(path.join(srcDir, 'a.txt'), 'trusted-bytes');

  const tamperMock = createBlobStoreServer(true);
  await new Promise<void>((resolve) => tamperMock.server.listen(sockPath, resolve));
  const tamperProxy = createBlobStoreServer(true);
  await new Promise<void>((resolve) => tamperProxy.server.listen(0, '127.0.0.1', resolve));
  const proxyPort = (tamperProxy.server.address() as AddressInfo).port;
  const proxyUrl = `http://127.0.0.1:${String(proxyPort)}`;

  try {
    const pub = await publishLanHandoff({ sourceDir: srcDir, stageDir, socketPath: sockPath });
    assert.equal(pub.published, true);
    const stored = tamperMock.blobs.get(pub.sha256)!;
    tamperProxy.blobs.set(pub.sha256, stored);

    // Tampered unix + tampered proxy must both reject and return hit=false
    const resTamper = await restoreLanHandoff({
      sha256: pub.sha256,
      destDir: outDir,
      socketPath: sockPath,
      proxyUrl,
    });
    assert.deepEqual(resTamper, { hit: false, transport: 'none', bytes: 0 });
    assert.equal(existsSync(outDir), false);

    // 404 miss
    const resMiss = await restoreLanHandoff({
      sha256: 'f'.repeat(64),
      destDir: outDir,
      socketPath: sockPath,
      proxyUrl,
    });
    assert.deepEqual(resMiss, { hit: false, transport: 'none', bytes: 0 });

    // Invalid SHA, missing socket, bad proxy URL, empty product dir, invalid CLI usage
    assert.deepEqual(await restoreLanHandoff({ sha256: 'bad', destDir: outDir, socketPath: sockPath }), {
      hit: false,
      transport: 'none',
      bytes: 0,
    });
    assert.deepEqual(
      await restoreLanHandoff({ sha256: 'a'.repeat(64), destDir: outDir, proxyUrl: 'not-a-url' }),
      { hit: false, transport: 'none', bytes: 0 },
    );
    assert.deepEqual(
      await publishLanHandoff({ sourceDir: srcDir, stageDir, socketPath: path.join(root, 'nope.sock') }),
      { published: false, sha256: '', bytes: 0 },
    );
    assert.deepEqual(
      await publishLanHandoff({ sourceDir: emptyDir, stageDir, socketPath: sockPath, productOnly: true }),
      { published: false, sha256: '', bytes: 0 },
    );
    assert.equal(await runCli(['unknown']), 2);

    // Unreachable proxy port + non-http proxy protocol + put to closed socket
    assert.deepEqual(
      await restoreLanHandoff({ sha256: 'a'.repeat(64), destDir: outDir, proxyUrl: 'https://127.0.0.1:1' }),
      { hit: false, transport: 'none', bytes: 0 },
    );
    assert.deepEqual(
      await restoreLanHandoff({ sha256: 'a'.repeat(64), destDir: outDir, proxyUrl: 'http://127.0.0.1:1' }),
      { hit: false, transport: 'none', bytes: 0 },
    );
    assert.equal(
      await runCli(
        ['get', '--sha', 'a'.repeat(64), '--dir', outDir, '--socket', path.join(root, 'missing.sock'), '--proxy', 'http://127.0.0.1:1'],
        {},
      ),
      0,
    );
  } finally {
    await new Promise<void>((resolve) => tamperMock.server.close(() => resolve()));
    await new Promise<void>((resolve) => tamperProxy.server.close(() => resolve()));
    rmSync(root, { recursive: true, force: true });
  }
});
