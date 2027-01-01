# Iron Trial — Medieval Combat Sandbox V0.16

獨立的三維近戰實驗場；Castle Builder 完整保留、不修改。目標是先驗證武器三維操控和命中部位，暫不做完整遊戲。

## 啟動

需要 Node.js 20.19+ 或 22.12+（Vite 7）。首次下載後：

```bash
npm ci
npm run dev
```

瀏覽器開啟終端顯示的本機 URL（預設 http://localhost:5173）。V0.16 使用 ES modules + WebAssembly，**不能像 V0.1 一樣直接雙擊 index.html**。
如需發佈：`npm run build`，將 dist 放在靜態 HTTP 伺服器。舊版仍可直接打開 `public/legacy/v0.1.html` 或在新版點 V0.1。

## 操作

- WASD / 方向鍵移動，移動時保持原本朝向和攻擊方向；站定且放開左鍵才自動朝向靜止獸人。
- **方向揮砍（預設）**：按住左鍵拉向八個方向之一（上、下、左、右、左上、右上、左下、右下），武器就舉到那一側蓄力；放開後砍向對側。按越久傷害越高、出手越快；直接點擊會重複上一個方向。揮砍途中移動滑鼠可小幅修正落點，每刀最多命中一次。匆忙點擊只有一半力道。
- **瞄準部位**：上、左上、右上砍頭和肩膀；左、右砍手臂；下、左下、右下掃腿。左右以你看到的為準，獸人持武器的手在你的左邊。
- **部位傷害**：同一個部位先「重傷」（變黃），再砍就斷（變紅）；長劍和戰斧砍斷，鋼錘打斷骨頭。獸人斷了右手，武器會掉在地上，牠會走過去彎腰用左手撿起來再打，出刀較慢、力道較弱、格擋容易被震開，撿的時候是你的機會；兩隻手都沒了就用頭槌撞你（格擋上方可以擋下）；只斷左手則格擋變弱；斷一條腿就跪著打、不能走；斷兩條腿或頭就倒下。被砍斷的地方會持續失血。手腳受的傷只有六成算進總血量。你自己的手腳只會受傷變弱，不會斷。
- **傷口**：砍中的地方會破開；長劍和戰斧劃過身體時，刀口跟著刀刃一路裂開，就算先砍到手臂，接著劃過的胸口也會留下刀口（只影響外觀，傷害仍只算先碰到的部位）。血從刀口噴出，之後繼續湧血、滴血。傷口裡露出肌肉、骨頭、肋骨和內臟；盔甲也會被砍破。長劍劃出長口，戰斧較短較寬，鋼錘砸出圓洞。傷口會跟著身體動，也會留在屍體和斷肢上。你自己也會。
- **打擊感**：力道越大，命中瞬間停頓越久、鏡頭震得越多、對手退得越遠。刀有淡淡的刀光，砍到盔甲或被格擋會噴火花和碎屑並閃一下光，斷肢和最後一擊會放慢，最後一擊鏡頭會靠近。按 M 開關聲音；系統設定「減少動態效果」時不會震動和拉近。
- **格擋**：按住右鍵並拉向來刀的那一側，涵蓋該方向及左右相鄰兩個方向。擋下後對手會硬直，是反擊的機會。在被砍中前約 0.3 秒內才舉起就是**完美格擋**，對手硬直更久；連續亂按不會觸發。蓄力中按右鍵會取消出刀並改為格擋（假動作）。
- **看懂獸人**：你身邊的橘色箭頭是獸人正在蓄力的方向，變紅代表已經出刀；藍弧是格擋範圍，獸人身邊有藍弧時，換沒被擋住的方向砍。
- T 切換獸人會出招／當木樁。方向模式下會一直面向敵人，只有出刀途中方向鎖定，可以趁獸人出刀時側移閃開。
- V 切換到舊的**自由操控**，以下三項只適用於該模式：
- 按住滑鼠左鍵拖曳揮砍：左右拖曳橫揮，向自己拉蓄力舉起，向敵人推下劈，斜拖就是斜砍。Shift＋上下拖曳獨立控制高低。手肘、軀幹、重心、手腕會自動配合；手感不受攝影機角度影響。
- 空心圓是劍尖要去的位置；劍有慣性，會慢一點追上並甩過去。金色小球（右肘）只在除錯模式顯示。按住左鍵時才會計算傷害。
- 放開左鍵回到備戰姿勢；自由操控模式移動期間鎖定原來的攻擊方向。
- 1/2/3 切換長劍、戰斧、鋼錘；R 重置。
- C 切換 collider debug：綠色是獸人部位碰撞體，黃色是武器碰撞體，淡黃色線連接實際劍尖與目標劍尖。
- 左下方滑桿調整俯視角 25°–85°；滾輪縮放。

## 架構及移植

- Three.js 0.180.0 負責渲染；Rapier 0.19.3 WASM 負責真正的三維剛體碰撞，固定 120Hz 更新、快速揮擊進行額外三維碰撞子步。
- `src/castle/` 從原專案讀取的 figure、horrors、arsenal、armour、pose、span、moves、weapon 模組，將本地 Three.js import 換成 npm 套件。來源： https://github.com/briane668/castle-builder 。保留原本生成式網格、人形關節命名、武器與盔甲，並以 `models.js` 轉接 Three.js Mesh；不依賴守城遊戲的經濟、地形或 AI。
- `models.js`：原 15 關節骨架；雙臂由 `control.js` 以固定骨長的二骨 IK 擺放，備戰步伐由 `pose.js` 的 `stance` 欄位（本專案新增）控制。
- `physics.js`：14 個身體碰撞體跟隨骨架；武器為 kinematic 剛體，跟隨 `control.js` 解出的握持姿態，Rapier sensor overlap 事件判定部位；快速移動以多子步掃掠降低穿透風險。敵人也是 kinematic 身體，活著時沒有真實反彈或阻擋；倒下後由 `ragdoll.js` 接手。依碰撞時武器速度和質量轉成遊戲化 HP。
- `main.js`：控制、攝影機、碰撞除錯、HP、簡單受擊姿勢／倒地；畫面在兩個固定物理步之間內插，60／144 Hz 都平順。無音效或盾牌。
- 武器和身體 collider 近似模型外型；握柄與手腕使用同一個可及姿態；命中時揮擊會損失速度，但不模擬反彈。傷害規則與真實人體傷害無關。

## 驗證

```bash
npm test
npm run build
npm run test:browser
```

測試包含 V0.1 邏輯、14 部位碰撞體、垂直高度隔離、真實 Rapier 命中與 HP、手臂 IK 骨長、揮擊動作（不穿過自己、不跳動、發力順序、刃口方向、24 種武器／揮法組合命中）、導入幾何，以及 Chromium 內的實際滑鼠拖曳命中、垂直控制、碰撞體開關、武器切換、攝影機和重置。瀏覽器自動測試使用 devDependencies 內的 Chromium，部分非 Linux 環境可能需自行調整測試 executablePath。

移植原始版本參考：Castle Builder commit 57b39673ff67e7a90e27635d56e65cf05ee41b4e。

## GitHub Pages（main / root）

網站： https://briane668.github.io/medieval-combat-sandbox-repository/

若 Pages 的來源為 Deploy from a branch / main / (root)，無須先執行 Vite build。根頁面使用相對路徑與瀏覽器 import map，從 repository 自帶的 vendor/ 載入固定版本 Three.js 及 Rapier WASM 相容模組，不依賴 CDN。一般本機開發與正式 Vite build 仍使用 npm lockfile 依賴。也可以改採 GitHub Actions 建置後部署 dist。

靜態 Pages 驗證：`node tests/pages.mjs` 或 `node tests/pages.mjs https://briane668.github.io/medieval-combat-sandbox-repository/`。

### 防止 GitHub Pages 混用舊版模組
修改 `src/` 或版本後執行 `npm run stamp:pages` 並同時提交 index.html。Import map 會為整個本機模組圖附加同樣的內容雜湊版本，避免瀏覽器把新版 main.js 配到舊版 control.js。npm test 會檢查版本戳記是否一致；Vite build 仍使用自己的雜湊資產。

## 揮擊模型（`src/control.js`）

滑鼠移動的是「架勢空間」裡的一點（右→左 × 低→高），分三層變成動作：

1. **架勢 `GUARDS`**：九個真實劍術架勢各記錄手的位置、劍身方向、手肘朝向，中間平滑內插。揮過中線時手臂自然伸展。快速高位橫揮會改走 `HIGH_CUT`，下劈會切向中線再回到自己那一側。
2. **手臂**：有質量的彈簧，有出力上限；`HANDLING` 依武器設定 `freq`（反應）、`damp`（收勢）、`accel`（力氣／重量）。軀幹、重心先動，手臂跟上。
3. **劍身**：由手帶動的擺，`wrist` 是手腕力道、`lag` 是滯後量，`RELEASE` 決定多晚甩出。刃口自動轉向揮動方向。

### 方向揮砍（`src/strike.js`）

`WAYS` 定義八刀的蓄力位置、收勢位置和蓄力時劍身後擺的方向；`TEMPO` 依武器設定蓄力與揮砍秒數；`pace()` 是加速、爆發、收勢的節奏曲線。上面三層模型兩種模式共用。`VERBOSE=1 node tests/strike.mjs` 會列出每種武器、每個方向的數據。

### 對打（`src/duel.js`）

`Fighter` 是一名戰士（玩家和獸人規則相同），`Duel` 負責移動、格擋、受擊硬直和倒地，`Brain` 是獸人的判斷：它和玩家一樣只能透過 `Strike` 出招，看到你的蓄力後要過一段反應時間才能格擋，所以途中換方向可以騙過它。格擋時間在 `strike.js` 的 `PARRY`，格擋姿勢在 `control.js` 的 `BLOCKS`。

調難度：獸人傷害是 `duel.js` 裡 `ORC` 的 `force`，出刀速度是 `tempo`（越大越慢），`maim` 決定手腳會不會斷；攻擊間隔、格擋機率、反應時間在 `Brain`。`node tests/duel.mjs` 會用幾種假玩家各打十場並列出勝率。

### 打擊感

- `src/feel.js`：停頓、震動、刀光、火花、碎屑、閃光、終結鏡頭，只看 `Duel` 的事件，不影響勝負。強弱都在 `FEEL`。擊退是規則的一部分，在 `duel.js` 的 `knock()`。
- `src/sound.js`：聲音全部即時合成，沒有音檔；`SOUNDS` 每一行是一種聲音，由雜訊和音調疊成。
- `node tests/feel.mjs` 會列出輕砍、重砍、鋼錘的停頓時間、震動和退後距離。

### 部位傷害與斷肢

- `src/wounds.js`：純規則。`LIMBS` 是每個部位耐多少傷害、斷了每秒失血多少；`CUTS` 是砍中哪裡從哪裡斷；`Wounds` 算出變慢、變弱、跪下等後果。
- 斷手之後：`Fighter.grip` 是握武器的手，`fetch()` 是彎腰撿武器，`Duel.ram()` 是頭槌。左手的動作不另外寫，`actor.left` 和 `Strike.left` 把右手那套鏡射過來。左手弱多少看 `wounds.js` 的 `slow` 和 `strength`；`node tests/onehand.mjs` 會列出左右手力道和各狀態的勝率。
- `src/ragdoll.js`：倒地的身體和斷下的肢體，15 個關節當質點、骨頭是固定長度的連桿（改自 Castle Builder 的 `react.js`）。
- `src/gore.js`：只管畫，噴血、地上血跡、斷口、飛出去的肢體（斷口與血跡圖樣改自 `flesh.js`、`props.js`）。
- `src/torn.js`：會破的傷口。`wound()` 從刀身接觸點打一條射線到皮膚表面，記成該骨頭的一道傷口；`torn()` 讓材質把洞裡的像素丟掉，外層挖得多、裡層挖得少（`LAYERS`），所以看得到一層層。大小在 `MARKS`（各武器）和 `FIT`（各部位上限），每個部位最多 5 道。裡面的肌肉骨頭在 `src/castle/flesh.js`，只在有傷口時才畫。
- `torn.js` 的 `draw()` 在命中後每一步延長刀口，`gore.js` 的 `follow()` 呼叫它並沿路噴血，`leak()` 是傷口之後的流血。`node tests/bleed.mjs` 會列出每種砍法在軀幹留下多長的刀口。
- `VERBOSE=1 node tests/wounds.mjs` 列出每種武器、每個方向砍中的部位和傷害。

想調手感：太重或太輕改 `accel`，跟手程度改 `freq`，甩劍感改 `lag` 和 `RELEASE`，姿勢不好看改 `GUARDS`。`VERBOSE=1 node tests/swing.mjs` 會列出每種武器、每種揮法的劍尖速度、滯後、與自己身體的間距及命中結果。
