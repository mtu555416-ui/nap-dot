import test from 'node:test';
import assert from 'node:assert/strict';
import {restingEnergy,energyEstimate,portionNutrients,macroEnergy,exerciseCalories,weightTrend,readiness,weeklySummary,trainingPlan,coachRules} from '../www/health-core.mjs';

const p={sex:'m',age:30,h:175,w:70,pal:1.55,goalAdjust:0};
test('Mifflin-St Jeor và TDEE PAL, không cộng thêm tập',()=>{
  assert.equal(restingEnergy(p),1648.75);
  const e=energyEstimate(p);
  assert.equal(e.ok,true);assert.equal(e.tdee,2555.5625);assert.equal(e.target,e.tdee);
});
test('Nhóm đặc biệt không được tạo mục tiêu hạn chế tự động',()=>{
  const e=energyEstimate({...p,goalAdjust:-300},{pregnant:true});
  assert.equal(e.restricted,true);assert.equal(e.target,e.tdee);assert.equal(e.requiresReview,true);
});
test('Dữ liệu thiếu khác 0 và khẩu phần theo 100g',()=>{
  assert.deepEqual(portionNutrients({kcal:130,protein:10,fiber:null},150),{kcal:195,protein:15,fiber:null});
  assert.equal(portionNutrients({kcal:100},-1),null);
});
test('4/4/9 macro kcal',()=>assert.equal(macroEnergy({protein:120,carbs:260,fat:80}),2240));
test('MET tách calo toàn phần và calo hoạt động',()=>{
  const r=exerciseCalories(4,70,30);assert.equal(r.total,147);assert.equal(r.active,110.25);
  assert.equal(exerciseCalories(4,70,-10),null);
});
test('Ngày thiếu cân không được điền giả; trung bình theo số mẫu',()=>{
  const w=weightTrend([{date:'2026-11-23',kg:72},{date:'2026-11-29',kg:70},{date:'2026-11-30',kg:71}]);
  assert.equal(w.at(-1).samples,2);assert.equal(w.at(-1).movingAvg,70.5);
});
test('Ghi ăn chưa đủ không được tính thành ngày 0 kcal',()=>{
  const days={
    '2026-11-28':{full:true,wa:1700,st:5000,e:[{id:'x',g:100}],g:{ex:[{k:'sq',s:[[20,10],[20,0]]}]}},
    '2026-11-29':{full:false,wa:1000,st:3000,x:[{min:20}],wt:70},
    '2026-11-30':{full:true,wa:1200,st:7000,wt:70.2}
  };
  const w=weeklySummary(days,'2026-11-30');
  assert.equal(w.completeDays,2);assert.equal(w.workoutDays,2);assert.equal(w.sets,1);
  assert.equal(w.steps,15000);assert.equal(w.cardioMinutes,20);assert.equal(w.weightSamples,2);
});
test('Cờ nguy hiểm ưu tiên dừng tập',()=>{
  assert.equal(readiness({chestPain:true,energy:5}).level,'stop');
  assert.equal(readiness({}).level,'unknown');
  assert.equal(readiness({sleepHours:0}).level,'light');
  assert.equal(readiness({newInjury:true}).level,'caution');
  assert.equal(readiness({sleepHours:5}).level,'light');
  assert.equal(readiness({sleepHours:8,stress:2,energy:4}).level,'normal');
});
test('Giáo án tạo trong phạm vi 2–4 buổi và mô tả khởi động',()=>{
  const x=trainingPlan({days:4,equipment:'home',level:'beginner'});
  assert.equal(x.sessions.length,4);assert.equal(x.sessions[0].exercises[0].sets,2);
  assert.ok(x.sessions[0].warmup.length>0);
});
test('Coach offline không đưa lời khuyên tập khi có dấu hiệu nguy hiểm',()=>{
  const a=coachRules({checkin:{fainted:true},weekly:{completeDays:0}});
  assert.equal(a.length,1);assert.match(a[0],/Ngừng tập/);
});
