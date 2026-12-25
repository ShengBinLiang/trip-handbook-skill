# 繪本風：生圖再拆層

工具要有生圖功能才能做。以下全部由同一個工具完成。

從 `starter` 開始時，先刪掉專案裡的 `art/draw.js`、`lay/` 和 `meta.json`，再把 `data.js` 的 `look` 改成 `picture`。不刪的話，每次建置都會蓋掉你排好的圖層。

## 1. 先做封面

生一張完整的封面，定下畫風、主角和配色。使用者同意後，每一張都要拿這張當參考圖。

提示詞要寫清楚：

- 媒材和質感，例如「粉彩水粉、細的深褐色輪廓線、淡淡的紙紋」。不要寫在世畫家、作品或角色的名字。
- 純側面、眼睛高度、沒有透視歪斜。
- 沒有文字、標誌、浮水印。
- 主角的固定特徵：毛色、背包、帽子。選「小小的點綴」時，寫明角色只佔畫面寬度的一成以內，坐在車窗邊或船上。選「純風景」時，寫明沒有人、沒有動物。

## 2. 拆成零件

每一景拆成 4 到 7 張，一次生一張，尺寸 16:9 橫幅：

- **整張圖**：天空、水面、路面。填滿畫面，中間不要有東西。
- **零件**：遠景、交通工具、主角、前景。一張一個，放在純洋紅 `#FF00FF` 底上。小小的點綴就把角色和車船畫在同一張；純風景就不畫角色，零件要有會動的東西，例如車、船、雲、風車。

零件的提示詞加上這段：

> One single isolated object on a perfectly flat pure magenta #FF00FF background: no shadow, no gradient, no glow, no ground, at least 60 px of magenta on every side, and no pink or purple in the object itself. Strict side view. The front points to the RIGHT.

會轉的東西另外畫：風車葉片、車輪各一張正面圖，車身那張就不要畫輪子。

生圖原檔放 `art/raw/`。

## 3. 去背

在專案資料夾裡跑：

```
python <skill>/template/tools/cut.py art/raw/bus.png art/raw/cut bus
```

- 樹葉、松針這種縫很多的圖加 `--leafy`。
- 粗黑外框的圖加 `--ink`。
- 一張圖有好幾個零件，名稱用逗號隔開，由上到下、由左到右排。

去背後疊在綠色或藍色底上看一次，注意葉縫、腿間、窗框有沒有殘留粉紅色。

## 4. 排進場景

寫一支 `art/layers.py`，在專案資料夾裡跑：

```python
import sys,os; sys.path.insert(0,os.environ['HANDBOOK']+'/tools')
from layers import *
save('sky',up('art/raw/sky.png').convert('RGB'))
place('bus','art/raw/cut/bus.png',670,824,580,1.6)
```

執行前先把環境變數 `HANDBOOK` 設成 `<skill>/template`。

- `save(名稱,圖,pos=(x,y))`：整張圖。
- `place(名稱,圖,左邊x,底部y,寬度,清晰度)`：零件，用底部對齊地面最準。
- `reflect(圖,tint=(r,g,b))`：做船的水面倒影。
- `python <skill>/template/tools/layers.py clean <前綴>`：刪掉某一景的舊圖層。

## 常見問題

| 狀況 | 做法 |
|---|---|
| 角色每張長得不一樣 | 每次都附封面和主角圖當參考 |
| 船或車朝左 | 重生，不要翻面，字和燈會反 |
| 飛機看起來要撞到橋 | 主角縮小、遠景推遠，中間留空 |
| 底部浮在空中 | 底部 y 往下移，或讓前景蓋住 |
| 檔案太大 | `widths.json` 寫 `{"圖層名":寬度}` 限制大小 |

不要畫既有角色，也不要照著真實的藝術作品畫。
