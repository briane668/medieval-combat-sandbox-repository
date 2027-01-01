# 專案約定

- 完成的工作在 `npm test`、`npm run test:browser`、`npm run build` 都通過後，直接合併到 `main` 並推送，不必再詢問（專案擁有者的長期授權）。測試沒過就不要合併。
- `main` 就是 GitHub Pages 線上版。改過 `src/` 或版本號後先執行 `npm run stamp:pages`，推送後用 `node tests/pages.mjs <線上網址>` 確認。
- 只做快轉合併，不要強制推送 `main`。
