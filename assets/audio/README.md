這些錄音取自同一位作者的專案 castle-builder（`assets/audio/orc`、`assets/audio/weapons`），由 OpenAI Sound AI 產生。正式公開販售前請確認 OpenAI 的使用條款。
哪個事件用哪個檔案、音量和變調寫在 `src/sound.js` 的 `HITS` 和 `VOICE`。

近戰音效（48 kHz 單聲道）
- `flesh_tear_01.wav` 到 `flesh_tear_03.wav` 以 `arrow_flesh_impact.wav` 的接觸段為底，疊加低頻撞擊、分群的短噪聲和滑音水滴。三個版本輪替播放。
- `blade_slice.wav` 重新剪輯並濾波 `metal_clash.wav`、`sword_swing.wav`，加入短促的鋼材共振與滑動噪聲。
- `Sound.play` 根據武器和刺擊狀態調整刀鋒聲，入肉聲在 6 毫秒後跟上。格擋和鋼錘各有獨立的混音。

長劍揮砍專用的 `sword_rend_01.wav` 至 `sword_rend_03.wav` 將原有的金屬碰撞、揮刀與箭矢入肉錄音分頻剪輯，疊加滑動的窄頻噪聲、短促撕裂、液滴與刀身餘振。三個版本的切離時間不同，獨立輪播。直刺、戰斧及拔劍仍使用原有分層混音。
