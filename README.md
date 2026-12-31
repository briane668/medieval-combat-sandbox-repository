# Iron Trial — Medieval Combat Sandbox V0.8

獨立的三維近戰實驗場；Castle Builder 完整保留、不修改。目標是先驗證武器三維操控和命中部位，暫不做完整遊戲。

## 啟動

需要 Node.js 20.19+ 或 22.12+（Vite 7）。首次下載後：

```bash
npm ci
npm run dev
```

瀏覽器開啟終端顯示的本機 URL（預設 http://localhost:5173）。V0.8 使用 ES modules + WebAssembly，**不能像 V0.1 一樣直接雙擊 index.html**。
如需發佈：`npm run build`，將 dist 放在靜態 HTTP 伺服器。舊版仍可直接打開 `public/legacy/v0.1.html` 或在新版點 V0.1。

## 操作

- WASD / 方向鍵移動，移動時保持原本朝向和攻擊方向；站定且放開左鍵才自動朝向靜止獸人。
- 按住滑鼠左鍵：直接控制整條右臂的肩關節揮動與抬舉角度；左右拖曳橫揮，向自己拉抬起手臂，向敵人推下劈。Shift＋上下拖曳獨立控制手臂高度。手肘在蓄力時自然彎曲，武器保持固定正握。
- 金色小球是右肘位置，空心圓是目標右肘姿態的投影。它們是手臂動作提示，不是控制武器或手腕的錨點。按住左鍵時才會計算傷害。
- 放開左鍵回到備戰姿勢；移動期間鎖定原來的攻擊方向。
- 1/2/3 切換長劍、戰斧、鋼錘；R 重置。
- C 切換 collider debug：綠色是獸人部位碰撞體，黃色是武器碰撞體，淡黃色線連接實際手肘與目標手肘。
- 左下方滑桿調整俯視角 25°–85°；滾輪縮放。

## 架構及移植

- Three.js 0.180.0 負責渲染；Rapier 0.19.3 WASM 負責真正的三維剛體碰撞，固定 120Hz 更新、快速揮擊進行額外三維碰撞子步。
- `src/castle/` 從原專案讀取的 figure、horrors、arsenal、armour、pose、span、moves、weapon 模組，將本地 Three.js import 換成 npm 套件。來源： https://github.com/briane668/castle-builder 。保留原本生成式網格、人形關節命名、武器與盔甲，並以 `models.js` 轉接 Three.js Mesh；不依賴守城遊戲的經濟、地形或 AI。
- `models.js`：原 15 關節骨架；右臂採肩關節與肘關節的正向運動學（FK），其他既有骨架維持原姿勢。
- `physics.js`：14 個身體碰撞體跟隨骨架；武器為 kinematic 剛體，跟隨正向運動學解出的手掌姿態，Rapier sensor overlap 事件判定部位；快速移動以多子步掃掠降低穿透風險。敵人也是 kinematic 身體，沒有真實反彈、阻擋或全身 Ragdoll。依碰撞時武器速度和質量轉成遊戲化 HP。
- `main.js`：控制、攝影機、碰撞除錯、HP、簡單受擊姿勢／倒地；揮擊時肩膀和軀幹有小幅跟隨旋轉。無敵人 AI、音效或完整盾牌/武器互撞。
- 武器和身體 collider 近似模型外型；握柄與手腕使用同一個可及姿態，手腕位移速度對稱與手腕可及範圍限制，僅允許從頭頂後方舉起武器，不允許低位繞背；目前先優先手感與穩定性，不模擬接觸後武器自然反彈。傷害規則與真實人體傷害無關。

## 驗證

```bash
npm test
npm run build
npm run test:browser
```

測試包含 V0.1 邏輯、14 部位碰撞體、垂直高度隔離、真實 Rapier 命中與 HP、手臂 IK 骨長、導入幾何，以及 Chromium 內的實際滑鼠拖曳命中、垂直控制、碰撞體開關、武器切換、攝影機和重置。瀏覽器自動測試使用 devDependencies 內的 Chromium，部分非 Linux 環境可能需自行調整測試 executablePath。

移植原始版本參考：Castle Builder commit 57b39673ff67e7a90e27635d56e65cf05ee41b4e。

## GitHub Pages（main / root）

網站： https://briane668.github.io/medieval-combat-sandbox-repository/

若 Pages 的來源為 Deploy from a branch / main / (root)，無須先執行 Vite build。根頁面使用相對路徑與瀏覽器 import map，從 repository 自帶的 vendor/ 載入固定版本 Three.js 及 Rapier WASM 相容模組，不依賴 CDN。一般本機開發與正式 Vite build 仍使用 npm lockfile 依賴。也可以改採 GitHub Actions 建置後部署 dist。

靜態 Pages 驗證：`node tests/pages.mjs` 或 `node tests/pages.mjs https://briane668.github.io/medieval-combat-sandbox-repository/`。

V0.7 手腕控制改版：先驗證手腕拖曳根本操作，不新增 AI、美術或傷害平衡。原本的自由剛體與劍尖關節控制保留於舊 commit。不同武器目前沿用既有質量；三種武器共用較快且對稱的姿態追隨參數；後續再依武器重量調整慣性與速度。

### 防止 GitHub Pages 混用舊版模組
修改 `src/` 或版本後執行 `npm run stamp:pages` 並同時提交 index.html。Import map 會為整個本機模組圖附加同樣的內容雜湊版本，避免瀏覽器把新版 main.js 配到舊版 control.js。npm test 會檢查版本戳記是否一致；Vite build 仍使用自己的雜湊資產。

V0.7 固定正握：先求解手肘與手腕，再建立前臂座標系。手掌與前臂共用旋轉，武器柄軸固定垂直於前臂（簡化的正握姿勢），不再用手腕座標獨立推算武器仰角。前臂可隨手臂姿態轉動，手腕本身不折轉；使用連續的手肘方向限制避免突發翻轉。

V0.8 右臂控制：輸入是肩關節水平揮動及抬舉角度，依抬舉自動彎曲肘部；按上臂長度計算肘部，再依前臂長度及肘角計算手腕。整條手臂、手掌與武器依骨骼階層連動，不再以手腕目標反解右臂。
