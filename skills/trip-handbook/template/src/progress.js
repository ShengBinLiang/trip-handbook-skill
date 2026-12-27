// 還原備份會整份替換 S，每次都從目前的存檔讀取。
const stopKey=(d,k)=>`s${d}_${k}`,gotStop=(d,k)=>!!S[stopKey(d,k)],markedDay=d=>!!S['day'+d];
function dayProgress(d){
 const stops=DAYS[d][6],total=stops.length,left=stops.filter((_,k)=>!gotStop(d,k)).length;
 return {total,left,count:total-left,done:!left};
}
function tripProgress(){
 const days=DAYS.map((_,d)=>dayProgress(d)),got=days.map(day=>day.done),count=got.filter(Boolean).length;
 const totalStops=days.reduce((n,day)=>n+day.total,0),checkedStops=days.reduce((n,day)=>n+day.count,0);
 return {got,count,all:count===days.length,totalStops,checkedStops};
}
function toggleProgress(id,render){
 const [d,k]=id.split('_').map(Number),on=!gotStop(d,k);
 S[stopKey(d,k)]=on;
 // 相簿依站點計算，日期列沿用 day 欄位。只有整天狀態改變時才寫入，取消時保留 false。
 const {done}=dayProgress(d),dayChanged=done!==markedDay(d);
 if(dayChanged)S['day'+d]=done;
 render({d,k,on,done,dayChanged});
 save();
}
