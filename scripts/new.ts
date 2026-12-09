import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ARTICLES_DIR = join("articles", process.argv[2]);

mkdirSync(join(ARTICLES_DIR, "images"), { recursive: true });
mkdirSync(join(ARTICLES_DIR, "drafts"), { recursive: true });

const template = `---
title: ""
tags: []
private: false
organization_url_name: null
slide: false
ignorePublish: true
---
`;
writeFileSync(join(ARTICLES_DIR, "ARTICLE.md"), template, { flag: "wx" });

const metadata = { id: null, updated_at: "" };
writeFileSync(join(ARTICLES_DIR, "qiita.metadata.json"), JSON.stringify(metadata, null, 2) + "\n", {
  flag: "wx",
});
