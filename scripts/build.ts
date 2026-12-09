import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { basename, join } from "node:path";
import { watch } from "chokidar";
import { fromMarkdown } from "mdast-util-from-markdown";
import { frontmatterFromMarkdown } from "mdast-util-frontmatter";
import { frontmatter } from "micromark-extension-frontmatter";
import { visit } from "unist-util-visit";

const SRC = "articles";
const DIST = "dist";
const PUBLIC = join(DIST, "public");
const BRANCH = "main";
const WATCH = process.argv.includes("--watch");
const IMAGE_SERVER = "http://127.0.0.1:8889";

function getRepository() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const url = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8" });
  return url.trim().match(/github\.com[:/](.+?)(?:\.git)?$/)![1];
}

function imageBaseUrl(name: string) {
  const origin = WATCH
    ? IMAGE_SERVER
    : `https://raw.githubusercontent.com/${getRepository()}/${BRANCH}/${SRC}`;
  return `${origin}/${encodeURIComponent(name)}/images/`;
}

const isFile = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile();

function imageVersion(path: string) {
  if (!isFile(path)) return "";
  return `?v=${createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 8)}`;
}

function rewriteImagePaths(md: string, name: string) {
  const base = imageBaseUrl(name);
  const tree = fromMarkdown(md, {
    extensions: [frontmatter()],
    mdastExtensions: [frontmatterFromMarkdown()],
  });
  const codes: [number, number][] = [];
  visit(tree, ["code", "inlineCode"], (node) => {
    codes.push([node.position!.start.offset!, node.position!.end.offset!]);
  });
  const inCode = (i: number) => codes.some(([start, end]) => start <= i && i < end);
  return md.replace(/(\]\(|src=["'])\.\/images\/([^)"'\s]+)/g, (match, prefix, file, i) =>
    inCode(i) ? match : `${prefix}${base}${file}${imageVersion(join(SRC, name, "images", file))}`,
  );
}

function injectMetadata(md: string, metadata: { id: string | null; updated_at: string }) {
  const lines = [
    `id: ${JSON.stringify(metadata.id)}`,
    `updated_at: ${JSON.stringify(metadata.updated_at)}`,
  ];
  return md.replace(/^---\r?\n/, (open) => `${open}${lines.join("\n")}\n`);
}

function build(name: string) {
  const dir = join(SRC, name);
  const md = join(dir, "ARTICLE.md");
  const metadata = join(dir, "qiita.metadata.json");
  if (!existsSync(md) || !existsSync(metadata)) return;

  const content = rewriteImagePaths(readFileSync(md, "utf8"), name);
  writeFileSync(
    join(PUBLIC, `${name}.md`),
    injectMetadata(content, JSON.parse(readFileSync(metadata, "utf8"))),
  );
  return name;
}

function buildAll() {
  mkdirSync(PUBLIC, { recursive: true });
  writeFileSync(
    join(DIST, "qiita.config.json"),
    JSON.stringify({ includePrivate: true }, null, 2) + "\n",
  );

  const names = readdirSync(SRC, { withFileTypes: true })
    .filter((dir) => dir.isDirectory())
    .map((dir) => build(dir.name));

  for (const file of readdirSync(PUBLIC)) {
    if (file.endsWith(".md") && !names.includes(basename(file, ".md"))) rmSync(join(PUBLIC, file));
  }
}

function serveImages() {
  const { hostname, port } = new URL(IMAGE_SERVER);
  createServer((req, res) => {
    const path = join(SRC, decodeURIComponent(new URL(req.url!, IMAGE_SERVER).pathname));
    if (!isFile(path)) return void res.writeHead(404).end();
    createReadStream(path).pipe(res);
  }).listen(Number(port), hostname);
}

function main() {
  if (WATCH) {
    buildAll();
    serveImages();
    watch(SRC, { ignoreInitial: true }).on("all", buildAll);
    return;
  }

  buildAll();
}

main();
