import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative } from "node:path";

const { cwd, tool_input } = JSON.parse(readFileSync(0, "utf8"));
const file = relative(cwd, tool_input.file_path);

if (/^articles\/.+\.md$/.test(file)) {
  execFileSync("pnpm", ["exec", "oxfmt", file]);
  execFileSync("pnpm", ["exec", "textlint", "--fix", file]);
}
