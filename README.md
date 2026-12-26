# 旅遊手冊 skill

把旅遊行程交給 AI，做成一本手機用的互動旅遊手冊。

每天一張會動的插畫，走完一站就打勾，走完一天有個小驚喜。導航、抽餐廳、票券、準備清單和記帳都在裡面，沒有網路也能用。

繪本風，**遼闊**：大片風景、留白多，安靜悠閒。

![繪本風示範，遼闊：瀨戶內跳島五日](docs/setouchi.webp)

繪本風，**身歷其境**：同一份行程，站到大建築腳下、坐到船邊和窗邊。

![繪本風示範，身歷其境：瀨戶內跳島五日](docs/closeup.webp)

2D 風：全部用程式畫。

![2D 風示範：北海道冬日五日](docs/hokkaido.webp)

<details>
<summary>小驚喜是什麼？想自己發現就別打開</summary>

手冊會依照旅程選一種：跑很多城市是**旅行地圖**，待在同一個城市是**街區地圖**，走完一天點亮一塊；有最想記住的畫面就切成**拼圖**，一天拼上一塊；一兩天的小旅行，或想記下每個地方，是**集章本**，每站蓋一個紀念章。

![旅行地圖](docs/album.webp)

</details>

行程都是虛構的，店名都有「示範」兩個字，請不要照著訂。

## 兩種畫風

| | 2D 風 | 繪本風 |
|---|---|---|
| 圖怎麼來 | 全部用程式畫 | AI 生圖，再拆成會動的圖層 |
| 需要生圖嗎 | 不用 | 要，可以讓 AI 直接生，或拿提示詞自己去生 |
| Claude Code | 可以 | 沒有內建生圖，要用提示詞自己去生；還沒從頭測過 |
| Codex | 可以 | 可以，用內建生圖從頭做到尾 |
| Antigravity | 可以 | 可以，用內建生圖從頭做到尾；圖多時會碰到生圖額度，約 5 小時後恢復 |

### 想省生圖額度

繪本風五天大約要 25 到 45 張圖，封面也要拆成好幾張。開始時選「給我提示詞」，AI 會做一頁清單，每張圖都有複製鍵。你貼到喜歡的生圖工具，把下載的圖放回資料夾，檔名不用改，後面的去背和排版由 AI 接手。

有 Google 帳號的話，可以用 [Google Flow](https://flow.google.com/)。依 [Google 的說明](https://support.google.com/flow/answer/16729550)，目前生圖不扣點數，沒有訂閱也能用；每天有張數上限，須年滿 18 歲，並在支援的地區（2026 年 12 月查詢，之後可能改變）。

## 沒有桌面工具

不用安裝，把[一次貼上就能用的提示詞](prompts/README.md)貼給 ChatGPT、Gemini 或 Claude，就能做出近似的效果。目前是在電腦上模擬測試，還沒在這些網站和 App 上實際貼過。沒有抽餐廳、票券和離線安裝，畫面也比較簡單。

## 安裝

先裝好 [Node.js](https://nodejs.org/) 和 [Python](https://www.python.org/)，電腦上要有 Edge 或 Chrome。測試用的是 Node.js 22 和 Python 3.14，建議裝這個版本以上。再裝三個 Python 套件：

```
pip install "pillow>=11.3" numpy playwright
```

下載這個專案後，把 `skills/trip-handbook` **整個資料夾複製**到你用的工具底下：

| 工具 | 複製到 | 怎麼叫它 |
|---|---|---|
| Claude Code | `~/.claude/skills/trip-handbook` | `/trip-handbook` |
| Codex | `~/.agents/skills/trip-handbook` | `$trip-handbook` |
| Antigravity | `~/.gemini/config/skills/trip-handbook` | `/trip-handbook` |

上面三個位置是照各工具的官方文件寫的。我們實際測過的是裝在單一專案裡（見下方），放在使用者資料夾的還沒測。

`~` 是你的使用者資料夾，Windows 是 `C:\Users\你的名字`。複製後重開工具。

不想自己動手，可以把這段話貼給你的 AI 工具：

> 請把這個專案的 `skills/trip-handbook` 資料夾，完整複製到你的 skill 資料夾，裝好 README 列的 Python 套件，再告訴我怎麼使用。

只想在某個專案裡用，就複製到那個專案的 `.claude/skills/`（Claude Code）或 `.agents/skills/`（Codex、Antigravity）。

## 使用

把行程貼給它，直接說你要什麼：

> 用 trip-handbook 把這份行程做成手機旅遊手冊，2D 風，主角是一隻柴犬。

它會先問缺少的資料，再畫圖、檢查，最後給你一個 `dist` 資料夾。用電腦打開裡面的 `index.html` 就能看。

要裝進手機、離線使用，得把 `dist` 整個放到 https 網站，再用手機打開並「加入主畫面」。

## 2D 風的主角

![六種角色範本](skills/trip-handbook/characters/preview.webp)

角色可以選三種：大大的主角、只在車窗或遠處出現的小小點綴，或完全沒有角色的純風景。

主角不是固定的。內附六種體型的範本，都會走路和揮手，AI 會挑最接近的一種，再照你的描述改造型。講得越清楚，差異越大，例如「主角是一隻穿雨衣、背藤籃的水獺」。

## 看示範

```
python skills/trip-handbook/template/build.py examples/setouchi-storybook dist/setouchi
python skills/trip-handbook/template/build.py examples/setouchi-closeup dist/closeup
python skills/trip-handbook/template/build.py examples/hokkaido-2d dist/hokkaido
```

再打開 `dist/setouchi`、`dist/closeup` 或 `dist/hokkaido` 裡的 `index.html`。

## 你的資料放在哪裡

- 打勾、筆記、記帳、飯店、航班和票券截圖只存在你那支手機的瀏覽器裡，不會上傳。
- 清除瀏覽器資料，這些紀錄也會消失。原始票券請另外留一份。
- 行程本身寫在 `index.html` 裡。放上網站後，拿到網址的人都看得到。
- 按「導航」時，會把地點名稱交給 Google 地圖或高德地圖。

## 測試狀況

只在 Windows 11 測過。手機畫面是用電腦瀏覽器模擬兩種 Android 尺寸，還沒用 iPhone 實機測過。「給我提示詞」的清單頁、收圖檢查和去背測過，還沒用 Google Flow 從頭走完一份手冊。

2026 年 12 月，我們把 skill 裝進全新的空專案，只給一段虛構行程，讓每個工具自己做到完成，再另外重跑檢查、打開圖來看：

| 工具 | 做了什麼 | 結果 |
|---|---|---|
| Antigravity CLI 1.6 | 京都奈良兩天，2D 風 | 檢查全過。柴犬會走路，每天姿勢不同 |
| Codex CLI 0.179 | 京都奈良兩天，2D 風 | 檢查全過。造型好看，但角色幾乎不動 |
| Antigravity CLI 1.6 | 飛驒一天，繪本風 | 檢查全過。連重畫共生 17 張圖後碰到額度上限（約 5 小時後恢復），少的兩張改用現有零件組合完成 |
| Codex CLI 0.179 | 飛驒一天，繪本風 | 檢查全過。生圖、去背、排圖層都自己完成 |
| Claude Code 2.1（Sonnet） | 京都奈良兩天，2D 風 | 檢查全過。第一次角色僵硬，起始專案加上走路範例後重做，柴犬會走路、揮手 |

上面測的是較早的版本。之後加的功能還沒讓三個工具從零測過：五種新的角色範本、角色三選一、繪本風的畫面感覺、小驚喜的新樣式，以及「給我提示詞」。

每次做出來的畫面都不一樣。不滿意就直接跟它說哪裡要改，例如「讓柴犬走路」「第二天換成騎腳踏車」。

兩份瀨戶內示範的圖由 Codex 生成，去背和排圖層是 Claude Code 做的；北海道示範由 Claude Code 完成。

## 授權

程式、文件和示範插畫採用 [MIT 授權](LICENSE)，著作權人是大花醫師。沒有內附字型和第三方圖示，用到的外部工具列在 [THIRD_PARTY.md](THIRD_PARTY.md)。
