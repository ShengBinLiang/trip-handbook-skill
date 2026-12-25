# 繪本風：生圖再拆層

工具要有生圖功能才能做。以下全部由同一個工具完成。

從 `starter` 開始時，先刪掉專案裡的 `art/draw.js`、`art/hero.js`、`character.js`、`lay/` 和 `meta.json`，`scenes.js` 整份重寫，再把 `data.js` 的 `look` 改成 `picture`。不刪的話，每次建置都會蓋掉你排好的圖層。

## 1. 先排構圖

照使用者選的畫面感覺來排：

- **遼闊**：全部用遠景。地平線、留白、小小的車船，安靜悠閒。每天換地形、天色和會動的東西，不要只換顏色。下面的鏡頭表和「立體感」可以跳過。
- **身歷其境**：像站在現場抬頭看，一景一個大主體，靠得很近，斜著畫。遠景最多一天。
- **混合**（沒說就用這個）：遠景和近的鏡頭穿插，遠景大約三分之一。

身歷其境和混合時，每一天先選一種鏡頭，寫成一張表，再開始生圖：

| 鏡頭 | 畫面 | 適合 |
|---|---|---|
| **街角大樓** | 站在街角往上看，一棟建築用斜角佔滿手機寬度，牆面往兩邊退遠 | 老屋、車站、旅館、博物館 |
| **抬頭看地標** | 站在腳下看，下寬上窄，高度佔畫面七成以上 | 塔、城、風車、摩天輪 |
| **室內** | 看得到屋頂、窗、樓層，中間有一個很大的東西 | 博物館、水族館、市場、機艙、車廂 |
| **貼近主體** | 船、車或一桌菜斜斜朝向你，佔手機寬度七成以上，看得到裡面 | 遊船、吃飯、買東西、泡湯 |
| **街道縱深** | 站在路中間，兩邊房子越遠越小，盡頭有亮點 | 夜市、參道、運河 |
| **從高處看** | 前面是一片屋頂，後面升起地標 | 展望台、纜車、城市 |
| **遠景** | 一條地平線，山、海、梯田 | 海島、草原、搭船 |

- 相鄰兩天用不同鏡頭，室內、街上、水邊、高處輪流。三天以上至少用三種。
- 建築看得到細節：瓦片、窗格、木紋、陽台、盆栽、燈。
- 真的要橫著開過畫面的車船用純側面；停著的、慢慢漂的，斜著畫比較立體。

### 立體感怎麼來

由後往前四層，少一層就會變平：

1. 天空。
2. `'#'` 大數字，或在它後面再放一層遠景。
3. 主體。**屋頂或塔尖要蓋住數字下緣一部分**，數字看起來就在建築後面。蓋住三成以內，仍然要讀得出來。
4. 前景框：樹枝、燈籠、屋簷從上方角落垂下來，很近、很大，蓋住數字上緣一點點。深度用 `.4` 到 `.5`，傾斜手機時會和後面錯開。

## 2. 先做封面

生一張完整的封面，定下畫風、主角和配色。使用者同意後，每一張都要拿這張當參考圖。

提示詞要寫清楚：

- 媒材和質感，例如「粉彩水粉、細的深褐色輪廓線、淡淡的紙紋」。不要寫在世畫家、作品或角色的名字。
- 用哪一種鏡頭，以及最大的那個東西佔畫面多高。
- 沒有文字、標誌、浮水印。
- 主角的固定特徵：毛色、背包、帽子。選「小小的點綴」時，寫明角色只佔畫面寬度的一成以內，坐在車窗邊或船上。選「純風景」時，寫明沒有人、沒有動物。

## 3. 拆成零件

每一景拆成 4 到 7 張，一次生一張，尺寸 16:9 橫幅：

- **整張圖**：天空、水面、路面。填滿畫面，中間不要有東西。
- **零件**：遠景、交通工具、主角、前景。一張一個，放在純洋紅 `#FF00FF` 底上。小小的點綴就把角色和車船畫在同一張；純風景就不畫角色，零件要有會動的東西，例如車、船、雲、風車。

零件的提示詞加上這段：

> One single isolated object on a perfectly flat pure magenta #FF00FF background: no shadow, no gradient, no glow, no ground, at least 60 px of magenta on every side, and no pink or purple in the object itself.

- 車、船再加上：`Strict side view. The front points to the RIGHT.`
- 大主體再加上：`Seen from close by, looking up, strong three-quarter perspective, fills at least 90 percent of the picture height, visible tiles, wood grain and lattice.`
- 前景框再加上：`It touches the TOP edge only, hanging down from the top left and top right corners, very close to the viewer. The middle is empty magenta.`
- 街道縱深的房子分左右兩張，再加上：`It touches the LEFT edge only, very large and near at the left, getting smaller towards the centre.`（右邊那張寫 RIGHT）
- 近景的窗戶：整面牆畫滿，窗洞塗成純洋紅，去背後就能看到後面的風景。

會轉的東西另外畫：風車葉片、車輪各一張正面圖，車身那張就不要畫輪子。

生圖原檔放 `art/raw/`。

## 4. 去背

在專案資料夾裡跑：

```
python <skill>/template/tools/cut.py art/raw/bus.png art/raw/cut bus
```

- 樹葉、松針這種縫很多的圖加 `--leafy`。
- 粗黑外框的圖加 `--ink`。
- 一張圖有好幾個零件，名稱用逗號隔開，由上到下、由左到右排。

去背後疊在綠色或藍色底上看一次，注意葉縫、腿間、窗框有沒有殘留粉紅色。

## 5. 排進場景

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
- `place(…,joint=(x,y))`：要搭配 `puppet()` 轉動的零件，寫上關節在畫面上的座標。
- 前景框、左右兩邊的房子在 `scenes.js` 用 `L(x,縮放,y位移)`、`R(…)` 貼住手機邊緣，不同尺寸的手機才不會跑掉。左右各切成一張圖，才能各自貼邊。
- `reflect(圖,tint=(r,g,b))`：做船的水面倒影。
- `python <skill>/template/tools/layers.py clean <前綴>`：刪掉某一景的舊圖層。

## 常見問題

| 狀況 | 做法 |
|---|---|
| 角色每張長得不一樣 | 每次都附封面和主角圖當參考 |
| 船或車朝左 | 重生，不要翻面，字和燈會反 |
| 生圖額度用完 | 錯誤訊息會寫多久後恢復，等到那時再補。每張先生一次，全部有了再回頭重生不滿意的，額度才不會先花在重畫 |
| 飛機看起來要撞到橋 | 主角縮小、遠景推遠，中間留空 |
| 底部浮在空中 | 底部 y 往下移，或讓前景蓋住 |
| 檔案太大 | `widths.json` 寫 `{"圖層名":寬度}` 限制大小 |

不要畫既有角色，也不要照著真實的藝術作品畫。
