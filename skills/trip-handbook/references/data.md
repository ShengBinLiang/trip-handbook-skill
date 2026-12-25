# 行程資料 `data.js`

日期寫 `2030-04-06`，時間寫 `09:00`。天數從 0 開始算，第 1 天是 `0`。沒有內容的清單寫 `[]`，不能省略。

## `trip` 整趟旅程

| 欄位 | 內容 |
|---|---|
| `title` `short` `hero` | 完整標題、主畫面圖示下的短名、封面大字 |
| `look` | `flat`（2D）或 `picture`（繪本） |
| `start` `tz` | 出發日、當地時區（日本是 `9`） |
| `key` | 這趟旅程的代號，小寫英數、點、連字號，例如 `tokyo-2030.v1`。用了就不要改 |
| `carryFrom` | 換過 `key` 時，把舊的寫進來，手機上的紀錄才接得上；平常是 `[]` |
| `map` | `google` 或 `amap`（中國用高德，地名直接寫簡體） |
| `taxi` | 給司機看的卡片：`{hi:'當地語言的問候句', lang:'ja'}`。不坐車寫 `null` |
| `currency` | `{code:'JPY', name:'日圓', sign:'¥'}` |
| `hotels` | `[{city:'札幌', in:0, out:3}]`：第 1 天入住、第 4 天退房。名稱和地址由使用者在手機上填 |
| `cover` | 封面的顏色和貼紙，欄位同下面每天的 `colors` 到 `fx` |
| `album` | 小驚喜的樣式，可省略，見 `album.md` |
| `credits` | 圖片來源說明 |

## `days` 每一天

| 欄位 | 內容 |
|---|---|
| `title` `sub` `city` | 當天標題、一行重點、城市 |
| `area` | 當天主要逛的街區，最多 6 個字。同一個城市待好幾天時要寫 |
| `colors` | 三色：主色、深色（放白字）、按鈕色（放白字） |
| `sticker` | 當天的貼紙：相機 行李箱 明信片 飯糰 熱湯麵 咖啡 小船 燈塔 電車 雪人 橄欖 檸檬 星星 禮物 飛機，或自己在 `stickers.js` 加 |
| `toss` | 點畫面時丟出的貼紙，可省略 |
| `ride` | 時間軸上的交通工具：`plane car taxi bus train tram ferry bike walk sailboat` |
| `fx` | 飄落效果：`petal pink leaf glint bit star firework lantern mote bubble snow`。要符合季節 |
| `note` | 當天一句提醒 |
| `stops` | 站點，照時間先後排 |

### `stops` 每一站

| 欄位 | 內容 |
|---|---|
| `t` `at` | 時段（上午、下午）和開始時間 |
| `n` `d` | 站名、一句能照做的話 |
| `i` | 圖示名稱，全部在 `template/src/icons.js` |
| `q` | 地圖搜尋字，用當地語言。沒寫就沒有導航按鈕 |
| `city` | 和當天不同城市時才寫 |
| `food` `book` `spot` `flight` | 連到下面的清單：`food:['店名']`、`book:['預約 id']`、`spot:['地點名']`、`flight:'航班 id'` |

## 其他清單

| 清單 | 每一筆 |
|---|---|
| `flights` | `{id, d, from:'TPE', fromName, to, toName, title:'去程', note}`。航班號和時間由使用者在手機上填 |
| `booking` | `{id, n:名稱, s:要做的事, l:'3/20 前訂好', t:期限日期, d:第幾天, w:去哪訂, m:提醒}` |
| `food` | `{n:店名, c:城市, g:'吃'／'茶'／'禮', i:想吃什麼, m:備註, q:地圖搜尋字}` |
| `spots` | `{n:地點, to:正確下車點, why:為什麼, when:哪時候, city}`。寫容易走錯的地方 |
| `costs` | `[第幾天, 類別, 品項, 預估金額]`，類別有餐飲、交通、門票、購物、住宿、機票、其他 |
| `todo` | `[類別, 事項]` |
| `luggage` | `'護照'` |

## 不要寫進檔案

護照號碼、訂位代號、航班號、電話、信用卡。這些讓使用者在手機上自己填，只會留在那支手機裡。
