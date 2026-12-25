module.exports={
 trip:{title:'我的旅行手冊',short:'旅行手冊',hero:'兩天小旅行',look:'flat',start:'2030-04-06',tz:9,key:'my-trip.v1',carryFrom:[],map:'google',
  taxi:{hi:'こちらまでお願いします',lang:'ja'},currency:{code:'JPY',name:'日圓',sign:'¥'},
  hotels:[{city:'甲市',in:0,out:1}],
  cover:{colors:['#46b6ea','#123a5c','#d2392c'],sticker:'行李箱',ride:'walk',fx:'petal'},credits:'插畫由程式繪製。'},
 days:[
  {title:'坐火車出發',sub:'老街、晚餐',city:'甲市',colors:['#ffb23e','#4a2413','#b8371f'],sticker:'電車',ride:'train',fx:'petal',note:'今天走路多，穿好走的鞋。',stops:[
   {t:'上午',at:'10:00',n:'到甲市車站',d:'先寄行李，再出站。',i:'train',q:'甲市駅'},
   {t:'晚上',at:'18:00',n:'晚餐',d:'先抽籤，再決定吃哪間。',i:'bowl-chopsticks',food:['範例食堂']}]},
  {title:'海邊搭船',sub:'港口、回家',city:'乙港',colors:['#37c0c4','#0c4350','#d9481f'],sticker:'小船',ride:'sailboat',fx:'glint',note:'海邊風大，多帶一件外套。',stops:[
   {t:'上午',at:'09:30',n:'搭渡輪',d:'提早 20 分鐘到碼頭。',i:'ship',q:'乙港',book:['ferry']},
   {t:'下午',at:'15:00',n:'回家',d:'先領行李，再上車。',i:'home'}]}],
 flights:[],
 booking:[{id:'ferry',n:'渡輪票',s:'訂渡輪票',l:'3/20 前訂好',t:'2030-03-20',d:1,w:'換成你要訂的網站。',m:'風浪大會停開。'}],
 todo:[['證件','護照效期看過了']],luggage:['護照','充電器','外套'],
 food:[{n:'範例食堂',c:'甲市',g:'吃',i:'定食',q:'定食 甲市'}],spots:[],costs:[[1,'交通','渡輪票','']]};
