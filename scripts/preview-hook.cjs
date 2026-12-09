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
