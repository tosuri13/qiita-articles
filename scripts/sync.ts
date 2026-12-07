// qiita publishでdist/public/*.mdに書き込まれたidとupdated_atを、
// articles/<name>/qiita.metadata.jsonに書き戻す
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const SRC = "articles";
const PUBLIC = join("dist", "public");

for (const dir of readdirSync(SRC, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;

  const metadataPath = join(SRC, dir.name, "qiita.metadata.json");
  const builtPath = join(PUBLIC, `${dir.name}.md`);
  if (!existsSync(metadataPath) || !existsSync(builtPath)) continue;

  const fm = readFileSync(builtPath, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
  if (!fm) continue;
  const { id, updated_at } = parse(fm);

  const metadata = JSON.parse(readFileSync(metadataPath, "utf8"));
  if (metadata.id === id && metadata.updated_at === updated_at) continue;

  writeFileSync(metadataPath, JSON.stringify({ ...metadata, id, updated_at }, null, 2) + "\n");
  console.log(`Synced: ${dir.name} -> ${id}`);
}
