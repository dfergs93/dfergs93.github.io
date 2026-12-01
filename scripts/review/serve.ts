// The owner's review page, served locally: `npm run review -- <batch> [--port 4330]
// [--site http://127.0.0.1:4321]`. Binds 127.0.0.1 only; reach it over the tailnet the
// way the preview is reached. Serves the page at / and the owner's PDFs at /pdf/<id>.pdf.

import { createReadStream, readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { parseArgs } from 'node:util';
import { pageUrl, parseLayout } from '../audit/layout.ts';
import { parseTrace } from '../../shared/topics/trace.ts';
import { pdfPathFor, reviewHtml, type ReviewSource } from './build.ts';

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
const ids = new Set(sources.map((s) => s.id));
const layout = parseLayout(JSON.parse(readFileSync(new URL('layout.json', AUDIT), 'utf8')));
const files = new Set(readdirSync(PDFS));
const localPdfs = new Set([...ids].filter((id) => files.has(`${id}.pdf`)));

const html = reviewHtml(trace, sources, {
  siteUrl: values.site!,
  localPdfs,
  pageUrl: (page) => {
    const p = layout.pages.find((x) => x.id === page);
    return p ? pageUrl(p) : `/guidelines/${page}/`;
  },
});

const server = createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  if (req.method === 'GET' && path === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(html);
    return;
  }
  const pdf = /^\/pdf\/([^/]+)\.pdf$/.exec(path);
  const file = req.method === 'GET' && pdf ? pdfPathFor(pdf[1]!, ids, PDFS) : undefined;
  if (file) {
    res.writeHead(200, { 'content-type': 'application/pdf', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
    return;
  }
  res.writeHead(404, { 'content-type': 'text/plain' });
  res.end('Not found');
});

server.listen(Number(values.port), '127.0.0.1', () => {
  console.log(`Review of ${batch}: http://127.0.0.1:${values.port}/ (${trace.statements.length} statements, ${localPdfs.size} local PDFs)`);
});
