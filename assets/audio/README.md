早期錄音取自同一位作者的專案 castle-builder（`assets/audio/orc`、`assets/audio/weapons`），由 OpenAI Sound AI 產生。正式公開販售前請確認 OpenAI 的使用條款。
哪個事件用哪個檔案、音量和變調寫在 `src/sound.js` 的 `HITS` 和 `VOICE`。

近戰音效（48 kHz 單聲道）
- `flesh_tear_01.wav` 到 `flesh_tear_03.wav` 以 `arrow_flesh_impact.wav` 的接觸段為底，疊加低頻撞擊、分群的短噪聲和滑音水滴。三個版本輪替播放。
- `blade_slice.wav` 重新剪輯並濾波 `metal_clash.wav`、`sword_swing.wav`，加入短促的鋼材共振與滑動噪聲。
- `Sound.play` 根據武器和刺擊狀態調整刀鋒聲，入肉聲在 6 毫秒後跟上。格擋和鋼錘各有獨立的混音。

長劍揮空使用 `blade_slice.wav`：略過開頭的碰撞聲，在刀速最快時最響。戰斧與鋼錘揮空仍是 `sword_swing.wav`。

舊版長劍揮砍的 `sword_rend_01.wav` 至 `sword_rend_03.wav` 將原有的金屬碰撞、揮刀與箭矢入肉錄音分頻剪輯，疊加滑動的窄頻噪聲、短促撕裂、液滴與刀身餘振。三個版本的切離時間不同，獨立輪播。直刺、戰斧及拔劍仍使用原有分層混音。

## 玩家提供的近戰錄音

以下為玩家提供的 MP3 剪輯與混音，轉為 48 kHz 單聲道 WAV。作者及素材編號依檔名記錄，未附授權文件。

- `sword_slash_1` 至 `4` 使用 ragecore29 的 `sword-stabbing-flesh-with-splatter-2-4x-604103` 四次命中，分別混入 dragon-studio 的 `sword-slice-2-393845`（第 1、3 刀）和 `sword-slice-393847`（第 2、4 刀）。
- `sword_pierce_1` 至 `3` 使用 ragecore29 的 `sword-stabbing-flesh-with-splatter-1-3x-588319` 三次刺入，混入短版 `sword-slice-393847`。
- `guard_1` 至 `3` 取自 dragon-studio 的 `sword-fight-393849`，疊加 `sword-clashhit-393837` 的起音。第 4 組以 `sword-clashhit-393837` 為主，疊入 u_fe12rqkbth 的 `sword-clash-241729`。重複上傳的 393837 為相同錄音。
- `guard_perfect` 保留 `sword-clash-241729` 的長餘響，疊入 `sword-clashhit-393837`。鎧甲受擊 `armor_struck` 取自 dragon-studio 的 `armor-impact-from-sword-393843`，搭配少量 `sword-clash-241729`。
- ragecore29 的 `htf-blood-splatter-explode-478992` 剪成 `blood_spray`，在長劍或戰斧入肉後 75 毫秒播放。直刺使用較小音量，保留原有 588319 三段血肉聲。
