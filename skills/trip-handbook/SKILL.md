---
name: trip-handbook
description: 把旅遊行程做成手機用的互動旅遊手冊：單檔 HTML、每天一張會動的插畫、可離線、可打勾集章點亮旅行地圖，附導航、抽餐廳、票券、準備清單和記帳。使用者想把行程做成手冊、旅遊 app 或旅遊網頁，或要替既有手冊換行程、換插畫時使用。Use when turning a travel itinerary into an interactive mobile trip handbook.
---

# 旅遊手冊

把一份行程變成一個 `index.html`。引擎已經寫好，你只要填行程、畫場景、檢查。

下面的 `<skill>` 是這份 SKILL.md 所在的資料夾。引擎在 `<skill>/template/`，不用改它。

## 1. 先問清楚

一次問完，使用者已經說過的不要再問。他說不用問，就自己選合理的做法，交件時列出替他決定了什麼：

1. 每天的日期、城市、站點和時間。
2. 畫風選哪一種：
   - **2D 風**（`flat`）：全部用程式畫，不需要生圖，任何工具都能做。
   - **繪本風**（`picture`）：要有生圖功能。先確認自己有沒有內建生圖工具；沒有就照實說，請使用者改選 2D 風，或自己提供圖片。
3. 角色要多明顯：
   - **有主角**：每天做不同的事，最有故事感。再問主角是誰（人物、動物都可以，要原創）。
   - **小小的點綴**：風景為主，角色只在車窗、船上，或在遠處小小地走。也要問角色是誰。
   - **純風景**：沒有角色，靠車、船、雲、水、燈光來動。
4. 成品給誰看、放在哪裡。

票價、營業時間、訂位方式查不到就寫「請查官方公告」，不要編。

## 2. 建專案

需要 Node.js、Python、Edge 或 Chrome（測試環境是 Node.js 22、Python 3.14）。

```
pip install "pillow>=11.3" numpy playwright
```

把 `<skill>/starter/` 整個複製到使用者要的位置，就是新專案。先建置一次，確定環境正常：

```
python <skill>/template/build.py <專案> <專案>/dist
```

## 3. 填行程

改 `data.js`。欄位說明在 `references/data.md`。寫錯時建置會停下來，告訴你哪一天哪一站有問題。

`trip.key` 每趟旅程取不同名字，開始使用後不要改，手機裡的打勾和記帳靠它認。

## 4. 畫場景

`scenes.js` 要有「天數＋1」景，第一景是封面。

- 2D 風：讀 `references/flat.md`，圖寫在 `art/draw.js`。要有角色時，先從六種範本挑體型，再改造型。
- 繪本風：讀 `references/storybook.md`。先做封面給使用者看，同意後再畫每一天。
- 兩種都要讀 `references/scenes.md`：座標、圖層、動作。
- 想替集章地圖畫底圖，讀 `references/album.md`。不畫也可以，會自動用每天的縮圖拼成。

合理比好看重要：車、船、飛機往車頭的方向走，腳和輪子貼地，船在水裡，季節和天氣要對。

## 5. 檢查

```
python <skill>/template/test/check.py <專案>/dist
python <skill>/template/test/motion.py <專案>/dist <圖.png>
```

第一個檢查功能，要全部 OK。第二個輸出每一景的連續畫面，**一定要打開圖來看**。看什麼寫在 `references/checks.md`。

## 6. 交給使用者

給他 `dist/` 資料夾，並說明：

- 用電腦打開 `index.html` 就能看。
- 要在手機上離線使用、加到主畫面，得放到 https 網站。
- 手冊裡有行程和住處，網址不要公開張貼。

沒有使用者明確同意，不要上傳、部署或公開。
