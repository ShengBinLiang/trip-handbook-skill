# 檢查

## 功能

```
python <skill>/template/test/check.py <專案>/dist
```

會檢查兩種手機尺寸、集章、導航、記帳、票券、備份、離線和旅途中模式。可以只跑一部分：最後加 `pixel`、`s25`、`trip` 或 `offline`。有一項 FAIL 就要修好再交。

## 畫面

```
python <skill>/template/test/motion.py <專案>/dist motion.png
python <skill>/template/tools/film.py <專案>/dist film.png 1:3:1.2:4
```

`motion.py` 看全部場景。`film.py` 細看某一景：`1:3:1.2:4` 是第 1 天、從第 3 秒開始、每 1.2 秒一格、共 4 格；最後加 `:z` 會放大。每景大約要幾秒到十幾秒，一次看兩三景就好。

打開圖片，一格一格看：

- 車、船、飛機往車頭的方向走。
- 腳和輪子貼地，船在水裡，沒有東西懸空。
- 有主角時，每一景的主角都在做當天的事，姿勢不一樣。只有眼睛或影子在動，等於沒有動。
- 小小的點綴或純風景時，每一景至少有兩種東西在動，而且一眼看得出去了哪裡。
- 主角沒有被切掉，也沒有被標題或日期蓋住。
- 大數字讀得出來。
- 同一景的大小合理，不會撞在一起。
- 季節、天色、飄落物和行程相符。
- 沒有殘留的粉紅邊或白邊。

瀏覽器找不到時，安裝 Edge 或 Chrome，或執行 `python -m playwright install chromium`。
