const IMAGE_SERVER = "http://127.0.0.1:8889";
const IMGIX_URL = /https:\/\/qiita-user-contents\.imgix\.net\/([^?"\s]+)[^"\s]*/g;

const { QiitaApi } = require("@qiita/qiita-cli/dist/qiita-api");
const preview = QiitaApi.prototype.preview;

QiitaApi.prototype.preview = async function (...args) {
  const html = await preview.apply(this, args);
  return html.replace(IMGIX_URL, (url, encoded) => {
    const original = decodeURIComponent(encoded);
    return original.startsWith(IMAGE_SERVER) ? original : url;
  });
};

// pnpm では qiita-cli が node_modules/.pnpm/ 配下に置かれるため、Express 5 の
// res.sendFile() がパス中の ".pnpm" を隠しファイルとみなして 404 を返してしまう。
// そのため記事ページを直接開く・リロードすると index.html が返らないので、dotfiles を許可する。
const qiitaCliDir = require("node:path").dirname(require.resolve("@qiita/qiita-cli/package.json"));
const express = require(require.resolve("express", { paths: [qiitaCliDir] }));
const sendFile = express.response.sendFile;

express.response.sendFile = function (path, options, callback) {
  if (typeof options === "function") [options, callback] = [{}, options];
  return sendFile.call(this, path, { dotfiles: "allow", ...options }, callback);
};
