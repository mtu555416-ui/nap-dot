/* Pure domain rules for Nạp Đốt. No health claims, no DOM, no storage. */
export const VERSION='1.1.0';
const finite=n=>Number.isFinite(Number(n));
const between=(v,a,b)=>finite(v)&&Number(v)>=a&&Number(v)<=b;
export function restingEnergy(p){
  if(!p||!between(p.age,18,100)||!between(p.h,120,230)||!between(p.w,30,300)||!['m','f'].includes(p.sex))return null;
  return 10*Number(p.w)+6.25*Number(p.h)-5*Number(p.age)+(p.sex==='m'?5:-161);
}
export function isSpecialPopulation(flags={},profile={}){
  return !!(flags.pregnant||flags.breastfeeding||flags.eatingDisorder||flags.clinicalCondition||profile.age<18);
}
export function energyEstimate(profile,flags={}){
  const rmr=restingEnergy(profile);
  if(rmr==null)return {ok:false,reason:'Cần hồ sơ hợp lệ dành cho người trưởng thành.'};
  const pal=between(profile.pal,1.2,1.9)?Number(profile.pal):1.2;
  const tdee=rmr*pal;
  const restricted=isSpecialPopulation(flags,profile);
  const delta=between(profile.goalAdjust,-500,500)?Number(profile.goalAdjust):0;
  const proposed=tdee+delta;
  return {ok:true,rmr,tdee,pal,target:restricted?tdee:proposed,restricted,
    explanation:restricted?'Nhóm cần tư vấn chuyên môn: không tạo mục tiêu hạn chế/tăng năng lượng tự động.':'Ước tính từ RMR × PAL; PAL được hiểu đã phản ánh mức vận động thường ngày. Không cộng calo bài tập lần nữa.',
    requiresReview:restricted||proposed<rmr||Math.abs(delta)>300};
}
export function portionNutrients(per100,grams){
  if(!per100||!between(grams,0,10000))return null;
  const output={};for(const [key,val] of Object.entries(per100)){
    output[key]=val==null||!finite(val)?null:Number(val)*Number(grams)/100;
  }return output;
}
export function macroEnergy({protein=0,carbs=0,fat=0}={}){
  if(![protein,carbs,fat].every(n=>between(n,0,1000)))return null;
  return 4*Number(protein)+4*Number(carbs)+9*Number(fat);
}
export function exerciseCalories(met,weight,minutes){
  if(!between(met,1,20)||!between(weight,30,300)||!between(minutes,0,600))return null;
  const total=Number(met)*3.5*Number(weight)*Number(minutes)/200;
  return {total,active:Math.max(0,Number(met)-1)*3.5*Number(weight)*Number(minutes)/200};
}
export function weightTrend(entries,days=7){
  if(!Array.isArray(entries))return [];
  const sorted=entries.filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&between(x.kg,20,350)).sort((a,b)=>a.date.localeCompare(b.date));
  const unique=[...new Map(sorted.map(x=>[x.date,{date:x.date,kg:Number(x.kg)}])).values()];
  return unique.map(row=>{
    const end=Date.parse(row.date+'T12:00:00Z');
    const values=unique.filter(x=>{const delta=(end-Date.parse(x.date+'T12:00:00Z'))/86400000;return delta>=0&&delta<days}).map(x=>x.kg);
    return {...row,movingAvg:values.reduce((s,v)=>s+v,0)/values.length,samples:values.length};
  });
}
export function readiness(c={}){
  if(c.chestPain||c.fainted||c.severeBreathlessness||c.severePain)return {level:'stop',title:'Dừng tập',detail:'Có dấu hiệu cảnh báo. Ngừng tập và liên hệ hỗ trợ y tế khẩn cấp phù hợp.'};
  if(c.newInjury||c.pain===true)return {level:'caution',title:'Kiểm tra chấn thương',detail:'Tạm tránh bài làm tăng đau và hỏi chuyên gia y tế trước khi tiếp tục.'};
  const hasSleep=c.sleepHours!==null&&c.sleepHours!==undefined&&c.sleepHours!==''&&finite(c.sleepHours);
  const hasStress=between(c.stress,1,5),hasEnergy=between(c.energy,1,5);
  if(!hasSleep&&!hasStress&&!hasEnergy)return {level:'unknown',title:'Chưa có check-in',detail:'Chưa đủ thông tin để đánh giá khả năng phục hồi. Hãy ghi lại giấc ngủ, cảm nhận năng lượng hoặc mức stress.'};
  const s=hasSleep?Number(c.sleepHours):null,stress=Number(c.stress),energy=Number(c.energy);
  if((hasSleep&&s<6)||(hasStress&&stress>=4)||(hasEnergy&&energy<=2))
    return {level:'light',title:'Ưu tiên hồi phục',detail:'Cân nhắc buổi tập ngắn, giảm tải hoặc nghỉ; điều chỉnh theo cảm nhận.'};
  return {level:'normal',title:'Sẵn sàng theo cảm nhận',detail:'Có thể theo lịch đã chọn nếu cơ thể thoải mái và không xuất hiện triệu chứng bất thường.'};
}
export function weeklySummary(days,endDate){
  const end=new Date((endDate||new Date().toISOString().slice(0,10))+'T12:00:00Z');
  if(!Number.isFinite(end.getTime()))return null;
  const keys=Array.from({length:7},(_,i)=>new Date(end.getTime()-(6-i)*86400000).toISOString().slice(0,10));
  let full=0,workouts=0,sets=0,steps=0,water=0,cardio=0,weight=0,weightN=0;
  for(const k of keys){const d=days?.[k]||{};if(d.full)full++;
    const n=(d.g?.ex||[]).reduce((s,x)=>s+(x.s||[]).filter(y=>Number(y[1])>0).length,0);sets+=n;
    if(n>0||(d.x||[]).length>0||(d.tr||[]).length>0)workouts++;
    for(const x of d.x||[])cardio+=Number(x.min)||0;
    steps+=Number(d.st)||0;water+=Number(d.wa)||0;
    if(between(d.wt,20,350)){weight+=Number(d.wt);weightN++}
  }
  return {from:keys[0],to:keys[6],completeDays:full,workoutDays:workouts,sets,steps,waterMl:water,cardioMinutes:cardio,weightAvg:weightN?weight/weightN:null,weightSamples:weightN};
}
export function trainingPlan({days=3,equipment='gym',level='beginner'}={}){
  const n=between(days,2,4)?Math.round(Number(days)):3;
  const home=equipment==='home',advanced=level==='intermediate';
  const groups=[
    [{move:'Squat',name:home?'Squat ghế':'Goblet Squat'},{move:'Push',name:home?'Chống đẩy tường/ghế':'Chest Press'},{move:'Pull',name:home?'Row dây kháng lực':'Seated Cable Row'},{move:'Core',name:'Dead Bug'}],
    [{move:'Hinge',name:home?'Hip Hinge không tạ':'Romanian Deadlift nhẹ'},{move:'Lunge',name:'Reverse Lunge có hỗ trợ'},{move:'Push',name:home?'Chống đẩy ghế':'Dumbbell Shoulder Press'},{move:'Core',name:'Bird Dog'}],
    [{move:'Squat',name:home?'Sit-to-Stand':'Leg Press'},{move:'Pull',name:home?'Row dây kháng lực':'Lat Pulldown'},{move:'Hinge',name:'Glute Bridge'},{move:'Carry',name:home?'Farmer Carry bằng chai nước':'Farmer Carry'}],
    [{move:'Mobility',name:'Đi bộ hoặc đạp xe nhẹ'},{move:'Core',name:'Side Plank phù hợp'},{move:'Push',name:home?'Chống đẩy tường':'Incline Dumbbell Press'},{move:'Pull',name:home?'Band Pull Apart':'Face Pull'}]
  ];
  return {days:n,sessions:groups.slice(0,n).map((moves,i)=>({
    name:'Buổi '+(i+1)+' · '+(i===3?'Phục hồi chủ động':'Toàn thân'),
    warmup:'5–10 phút vận động nhẹ + làm quen động tác',
    exercises:moves.map(x=>({...x,sets:advanced?3:2,reps:x.move==='Core'?'20–30 giây':'8–12',restSeconds:90})),
    cooldown:'3–5 phút thả lỏng; dừng nếu đau hoặc khó chịu'
  })),note:'Giáo án minh họa cho người trưởng thành khỏe mạnh; tăng tải khi kỹ thuật vững và phục hồi tốt.'};
}
export function coachRules({flags={},checkin={},weekly=null}={}){
  const r=readiness(checkin);
  if(r.level==='stop')return [r.detail];
  const msgs=[r.detail];
  if(isSpecialPopulation(flags))msgs.push('Đặt mục tiêu dinh dưỡng và vận động cùng chuyên gia phù hợp trước khi dùng kế hoạch tự động.');
  if(weekly&&weekly.completeDays<4)msgs.push('Nhật ký ăn chưa đủ ngày: chưa thể suy luận xu hướng năng lượng; ưu tiên ghi nhận chính xác.');
  if(weekly&&weekly.workoutDays===0)msgs.push('Chưa có buổi tập ghi nhận trong 7 ngày; thử hoạt động nhẹ phù hợp thời gian và sức khỏe.');
  return msgs;
}
