import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

// Qiitaはローカル画像を扱えないため、画像はGitHubのraw URLで参照させる
function getRepository() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  try {
    const url = execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return url.trim().match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1];
  } catch {
    return undefined;
  }
}

const repository = getRepository();
if (!repository) {
  console.warn("GitHubリポジトリを特定できないため、画像パスは書き換えません");
}

function rewriteImagePaths(md: string, name: string) {
  if (!repository) return md;

  const tree = fromMarkdown(md, {
    extensions: [frontmatter()],
    mdastExtensions: [frontmatterFromMarkdown()],
  });
  const codes: [number, number][] = [];
  visit(tree, ["code", "inlineCode"], (node) => {
    codes.push([node.position!.start.offset!, node.position!.end.offset!]);
  });
  const inCode = (i: number) => codes.some(([start, end]) => start <= i && i < end);
  const base = `https://raw.githubusercontent.com/${repository}/${BRANCH}/${SRC}/${encodeURIComponent(name)}/images/`;
  return md.replace(/(\]\(|src=["'])\.\/images\//g, (match, prefix, i) =>
    inCode(i) ? match : `${prefix}${base}`,
  );
}

// qiita-cliが管理するidとupdated_atは、qiita.metadata.jsonからfrontmatterに注入する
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

function main() {
  if (process.argv.includes("--watch")) {
    watch(SRC, { ignoreInitial: true }).on("all", buildAll);
    return;
  }

  buildAll();
}

main();
