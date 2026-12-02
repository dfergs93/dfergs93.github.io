// The owner's review page, served locally: `npm run review -- <batch> [--port 4330]
// [--site http://127.0.0.1:4321]`. Binds 127.0.0.1 only; reach it over the tailnet the
// way the preview is reached. Serves the page at /, one page of the owner's copy at
// /view/<id>/<n> (an image from /page/<id>/<n>.png, rendered with poppler's pdftoppm), and
// the whole PDF at /pdf/<id>.pdf.

import { execFile } from 'node:child_process';
import { createReadStream, existsSync, readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { parseArgs } from 'node:util';
import { pageUrl, parseLayout } from '../audit/layout.ts';
import { parseTrace } from '../../shared/topics/trace.ts';
import { pdfPathFor, reviewHtml, viewerHtml, type ReviewSource } from './build.ts';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { port: { type: 'string', default: '4330' }, site: { type: 'string', default: 'http://127.0.0.1:4321' } },
});
const batch = positionals[0];
if (!batch) {
  console.error('usage: npm run review -- <batch> [--port 4330] [--site http://127.0.0.1:4321]');
  process.exit(1);
}

const AUDIT = new URL('../../docs/audit/', import.meta.url);
const PDFS = new URL('../../audit-sources/', import.meta.url).pathname;
const trace = parseTrace(JSON.parse(readFileSync(new URL(`stage-3/${batch}.json`, AUDIT), 'utf8')));
const raw = JSON.parse(readFileSync(new URL('sources.json', AUDIT), 'utf8'));
const sources: ReviewSource[] = Array.isArray(raw) ? raw : raw.sources;
const files = new Map(sources.map((s) => [s.id, s.file ?? `${s.id}.pdf`]));
const byId = new Map(sources.map((s) => [s.id, s]));
const layout = parseLayout(JSON.parse(readFileSync(new URL('layout.json', AUDIT), 'utf8')));
const localPdfs = new Set([...files.keys()].filter((id) => pdfPathFor(id, files, PDFS) !== undefined));

/** Runs a poppler tool; resolves its stdout, or undefined if it fails (no poppler, bad page). */
const run = (cmd: string, args: string[], encoding: 'buffer' | 'utf8') =>
  new Promise<Buffer | string | undefined>((done) =>
    execFile(cmd, args, { encoding, maxBuffer: 64 * 1024 * 1024 }, (err, out) => done(err ? undefined : out)),
  );
const pageCounts = new Map<string, number>();
async function pageCount(file: string): Promise<number | undefined> {
  if (!pageCounts.has(file)) {
    const info = (await run('pdfinfo', [file], 'utf8')) as string | undefined;
    const n = Number(/^Pages:\s+(\d+)/m.exec(info ?? '')?.[1]);
    if (!n) return undefined;
    pageCounts.set(file, n);
  }
  return pageCounts.get(file);
}
const images = new Map<string, Buffer>();

const html = reviewHtml(trace, sources, {
  siteUrl: values.site!,
  localPdfs,
  pageUrl: (page) => {
    const p = layout.pages.find((x) => x.id === page);
    return p ? pageUrl(p) : `/guidelines/${page}/`;
  },
});

const notFound = (res: ServerResponse, code = 404) => {
  res.writeHead(code, { 'content-type': 'text/plain' });
  res.end(code === 400 ? 'Bad request' : 'Not found');
};

const server = createServer(async (req, res) => {
  let path: string;
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    return notFound(res, 400);
  }
  if (req.method !== 'GET') return notFound(res);
  if (path === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html);
    return;
  }
  const whole = /^\/pdf\/([^/]+)\.pdf$/.exec(path);
  const view = /^\/view\/([^/]+)\/(\d{1,4})$/.exec(path);
  const image = /^\/page\/([^/]+)\/(\d{1,4})\.png$/.exec(path);
  const id = (whole ?? view ?? image)?.[1];
  const file = id === undefined ? undefined : pdfPathFor(id, files, PDFS);
  if (!file || !id) return notFound(res);
  if (whole) {
    const name = files.get(id)!;
    res.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': `inline; filename="${name}"`, 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
    return;
  }
  const page = Number((view ?? image)![2]);
  const pages = await pageCount(file);
  if (!pages || page < 1 || page > pages) return notFound(res);
  if (view) {
    const source = byId.get(id)!;
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(viewerHtml({ id, name: source.short ?? id, page, pages }));
    return;
  }
  const key = `${id}/${page}`;
  if (!images.has(key)) {
    const png = (await run('pdftoppm', ['-f', String(page), '-l', String(page), '-png', '-r', '150', '-singlefile', file], 'buffer')) as Buffer | undefined;
    if (!png?.length) return notFound(res);
    images.set(key, png);
  }
  res.writeHead(200, { 'content-type': 'image/png', 'cache-control': 'private, max-age=3600' });
  res.end(images.get(key));
});

server.listen(Number(values.port), '127.0.0.1', () => {
  console.log(`Review of ${batch}: http://127.0.0.1:${values.port}/ (${trace.statements.length} statements, ${localPdfs.size} local PDFs)`);
  if (!existsSync('/opt/homebrew/bin/pdftoppm') && !existsSync('/usr/local/bin/pdftoppm') && !existsSync('/usr/bin/pdftoppm')) {
    console.warn('pdftoppm not found: pages open as images only with poppler installed (brew install poppler).');
  }
});
