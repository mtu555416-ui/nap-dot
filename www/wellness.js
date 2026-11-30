/* Nạp Đốt Wellness Hub v1 — phần mở rộng offline-first.
   Không tự thay đổi mục tiêu kcal; khuyến nghị chỉ là tham khảo. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const DAY=()=>new Date().toLocaleDateString('en-CA'); 
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
const num=(x,lo,hi)=>{const n=Number(x);return Number.isFinite(n)&&n>=lo&&n<=hi?n:null};
const fmt=x=>Math.round(x||0).toLocaleString('vi-VN');
const bridge=()=>window.NapDotBridge||null;
const profile=()=>bridge()?.getProfile()||{};
const config=()=>profile().wellness||{};
const dayKey=()=>bridge()?.getDayKey()||DAY();
const allDays=()=>bridge()?.getDays()||{};
const todays=()=>allDays()[dayKey()]||{};
const todayWell=()=>todays().wellness||{};
const screenKeys=['pregnancy','breastfeeding','eatingDisorder','renalDisease','heartDisease','diabetes','majorInjury','chestSymptoms'];
const flagged=c=>screenKeys.some(k=>c.screen&&c.screen[k])||((profile().age||0)<18);
const flagText={pregnancy:'Đang mang thai',breastfeeding:'Đang cho con bú',eatingDisorder:'Tiền sử rối loạn ăn uống',renalDisease:'Bệnh thận',heartDisease:'Bệnh tim mạch',diabetes:'Đái tháo đường/thuốc ảnh hưởng đường huyết',majorInjury:'Chấn thương cần đánh giá',chestSymptoms:'Đau ngực, ngất hoặc khó thở bất thường khi vận động'};
const nday=(s,d)=>{const x=new Date(s+'T12:00:00');x.setDate(x.getDate()+d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const week=()=>{const k=dayKey(),a=[];for(let i=6;i>=0;i--)a.push(nday(k,-i));return a};
const metrics=(span=7)=>{
 const keys=[];for(let i=span-1;i>=0;i--)keys.push(nday(dayKey(),-i));
 const ds=allDays(),b=bridge();let done=0,foodDays=0,kcalSum=0,minutes=0,sets=0,steps=0,stepsN=0,sleep=0,sleepN=0,water=0,waterN=0;
 const weights=[];const nutrients=[0,0,0,0];
 for(const k of keys){const d=ds[k];if(!d)continue;
  if(d.full)done++;
  if(d.e&&d.e.length){foodDays++;if(d.full&&b){const t=b.getTotals(k);if(t){kcalSum+=t[0]||0;for(let n=0;n<4;n++)nutrients[n]+=t[n]||0}}}
  minutes+=(d.x||[]).reduce((s,x)=>s+(Number(x.min)||0),0);
  if(d.g&&d.g.ex)for(const e of d.g.ex)sets+=(e.s||[]).filter(x=>Number(x[1])>0).length;
  if(d.st!=null){steps+=Number(d.st)||0;stepsN++}
  if(d.wa!=null){water+=Number(d.wa)||0;waterN++}
  if(d.wt>0)weights.push([k,Number(d.wt)]);
  if(d.wellness&&d.wellness.sleep>0){sleep+=d.wellness.sleep;sleepN++}
 }
 return {days:span,done,foodDays,kcalSum,minutes,sets,steps,stepsN,sleep,sleepN,water,waterN,weights,nutrients};
};
function saveConfig(patch){const b=bridge();if(!b)return false;const p={...profile(),wellness:{...config(),...patch,updatedAt:Date.now()}};b.saveProfile(p);renderEntry();return true}
function saveWell(patch){const b=bridge();if(!b)return false;const d=allDays()[dayKey()]||{e:[],x:[]};d.wellness={...(d.wellness||{}),...patch,updatedAt:Date.now()};b.saveDay(dayKey(),d);renderEntry();return true}
const alertHTML=c=>flagged(c)?'<div class="ndw-alert"><b>Ưu tiên an toàn</b><p>Thông tin sàng lọc cho thấy cần đánh giá cá nhân với chuyên gia. Ứng dụng tạm không đề xuất thâm hụt năng lượng hay tăng tải tự động. Trường hợp có đau ngực, ngất hoặc khó thở bất thường: dừng tập và tìm hỗ trợ y tế khẩn cấp.</p></div>':'';
const check=(key,label,on)=>'<label class="ndw-check"><input type="checkbox" data-key="'+key+'" '+(on?'checked':'')+'><span>'+esc(label)+'</span></label>';
let root=null,active='today';
function tabs(){return [['today','Tổng quan'],['nutrition','Dinh dưỡng'],['training','Tập luyện'],['recovery','Phục hồi'],['progress','Tiến trình'],['settings','Hồ sơ & an toàn']].map(([id,name])=>'<button class="'+(active===id?'on':'')+'" data-tab="'+id+'">'+name+'</button>').join('')}
function sheetHTML(){
 const c=config(),d=todayWell(),m=metrics(7),t=bridge()?.getTotals(dayKey()),en=bridge()?.getEnergy();
 const today=dayKey();const safe=flagged(c);
 if(active==='today'){
  return alertHTML(c)+'<div class="ndw-grid"><article><small>Ngày ghi đủ (7 ngày)</small><strong>'+m.done+'/7</strong></article><article><small>Buổi tập · hiệp hoàn thành</small><strong>'+fmt(m.sets)+'</strong></article><article><small>Vận động đã ghi</small><strong>'+fmt(m.minutes)+' phút</strong></article><article><small>Giấc ngủ TB ('+m.sleepN+' ngày)</small><strong>'+(m.sleepN?(m.sleep/m.sleepN).toFixed(1)+' giờ':'—')+'</strong></article></div>'+
   '<h3>Check-in hôm nay</h3><p class="ndw-note">Ghi cảm nhận để hiểu khả năng phục hồi. Những trường này là tùy chọn; dữ liệu sức khỏe chỉ lưu khi bạn đồng ý ở mục Hồ sơ & an toàn.</p>'+
   (c.consentHealth?'<div class="ndw-fields"><label>Năng lượng hôm nay (1–5)<select id="ndw-energy">'+[1,2,3,4,5].map(x=>'<option '+(d.energy==x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Stress (1–5)<select id="ndw-stress">'+[1,2,3,4,5].map(x=>'<option '+(d.stress==x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label>Đau bất thường / triệu chứng mới?<select id="ndw-symptom"><option value="no">Không</option><option value="yes" '+(d.symptom==='yes'?'selected':'')+'>Có</option></select></label><label>Ghi chú tự nguyện<input id="ndw-check-note" maxlength="180" value="'+esc(d.note||'')+'" placeholder="VD: mỏi vai sau buổi tập"></label></div><button class="ndw-primary" data-action="save-check">Lưu check-in</button>':'<div class="ndw-alert">Bật đồng ý lưu dữ liệu sức khỏe trong mục “Hồ sơ & an toàn” để dùng nhật ký check-in.</div>')+
   '<h3>Thói quen hôm nay</h3>'+['Ăn rau/quả trong bữa chính','Vận động phù hợp','Dành thời gian nghỉ/ngủ','Uống nước theo nhu cầu'].map((x,i)=>check('h'+i,x,(d.habits||[]).includes(i))).join('')+
   '<button class="ndw-secondary" data-action="save-habits">Lưu thói quen</button>';
 }
 if(active==='nutrition'){
  const protein=t?t[1]:0,carbs=t?t[3]:0,fat=t?t[2]:0,energy=t?t[0]:0;
  const p=c.hideCalories?'Đã ẩn theo lựa chọn':fmt(energy)+' kcal';
  const meals=d.mealPlan||{};
  return '<h3>Tổng kết ăn uống hôm nay</h3><div class="ndw-grid"><article><small>Năng lượng ghi nhận</small><strong>'+p+'</strong></article><article><small>Protein</small><strong>'+protein.toFixed(1)+' g</strong></article><article><small>Carbohydrate</small><strong>'+carbs.toFixed(1)+' g</strong></article><article><small>Chất béo</small><strong>'+fat.toFixed(1)+' g</strong></article></div>'+
  '<p class="ndw-note">Giá trị là tổng theo dữ liệu thực phẩm đã nhập; dữ liệu vi chất thiếu không đồng nghĩa bằng 0. Ngày chưa đánh dấu ghi đủ không được dùng tính mức ăn trung bình.</p>'+
  '<h3>Kế hoạch bữa ăn ('+esc(today)+')</h3><p class="ndw-note">Nhập món dự định và danh sách nguyên liệu; phần kế hoạch này không tự đưa món vào nhật ký calo.</p>'+
  '<div class="ndw-fields">'+[['b','Bữa sáng'],['l','Bữa trưa'],['d','Bữa tối'],['s','Bữa phụ']].map(([k,n])=>'<label>'+n+'<input maxlength="150" id="ndw-meal-'+k+'" value="'+esc(meals[k]||'')+'" placeholder="Món dự định..."></label>').join('')+
  '<label>Nguyên liệu cần mua (mỗi dòng một món)<textarea id="ndw-shop" rows="4" maxlength="1500" placeholder="Ức gà 300 g&#10;Rau muống 1 bó">'+esc(d.shopping||'')+'</textarea></label></div><button class="ndw-primary" data-action="save-nutrition">Lưu kế hoạch</button>'+
  '<h3>Nước uống</h3><div class="ndw-fields"><label>Mục tiêu tự chọn (ml/ngày)<input type="number" id="ndw-water" min="250" max="7000" value="'+esc(c.waterGoal||2000)+'"></label></div><p class="ndw-note">Đã ghi trong Nạp Đốt: '+fmt(todays().wa||0)+' ml. Mục tiêu nước không áp dụng cho trường hợp đang hạn chế dịch theo chỉ định y tế.</p><button class="ndw-secondary" data-action="save-water">Lưu mục tiêu</button>';
 }
 if(active==='training'){
  const plan=c.trainingPlan||{};const todayNum=(new Date(today+'T12:00:00').getDay()+6)%7;
  return alertHTML(c)+'<h3>Giáo án tuần của bạn</h3><p class="ndw-note">Lên lịch trước, thực hiện và ghi set/reps/kg ở tab “Tập luyện” hiện có. Không tự tăng tải khi có triệu chứng bất thường.</p>'+
  '<div class="ndw-fields">'+['Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy','Chủ nhật'].map((x,i)=>'<label>'+x+(todayNum===i?' · hôm nay':'')+'<input maxlength="150" id="ndw-plan-'+i+'" value="'+esc(plan[i]||'')+'" placeholder="VD: Toàn thân · squat, push, row"></label>').join('')+'</div>'+
  '<button class="ndw-primary" data-action="save-training">Lưu giáo án</button><h3>Đánh giá buổi tập</h3>'+
  (c.consentHealth?'<div class="ndw-fields"><label>RPE cả buổi (1–10)<input type="number" id="ndw-rpe" min="1" max="10" value="'+esc(d.sessionRpe||'')+'"></label><label>RIR trung bình (0–10)<input type="number" id="ndw-rir" min="0" max="10" value="'+esc(d.rir??'')+'"></label></div><button class="ndw-secondary" data-action="save-session">Lưu cảm nhận buổi tập</button>':'<p class="ndw-note">Đồng ý xử lý dữ liệu sức khỏe để ghi RPE/RIR và phục hồi.</p>')+
  '<h3>Nguyên tắc tập luyện</h3><p class="ndw-note">Ưu tiên kỹ thuật, tăng tiến dần, có ngày nghỉ. WHO khuyến nghị người trưởng thành hướng đến 150–300 phút aerobic vừa hoặc 75–150 phút mạnh mỗi tuần và tập sức mạnh tối thiểu 2 ngày, tùy sức khỏe cá nhân.</p><button class="ndw-secondary" data-action="go-gym">Mở sổ tập hiện tại</button>';
 }
 if(active==='recovery'){
  if(!c.consentHealth)return '<div class="ndw-alert">Bạn cần chủ động đồng ý lưu dữ liệu sức khỏe ở mục Hồ sơ & an toàn trước khi ghi giấc ngủ và cảm nhận phục hồi.</div>';
  return alertHTML(c)+'<h3>Giấc ngủ và phục hồi</h3><div class="ndw-fields"><label>Thời gian ngủ (giờ)<input type="number" min="0" max="20" step="0.25" id="ndw-sleep" value="'+esc(d.sleep??'')+'"></label><label>Mức mỏi cơ (0–10)<input type="number" min="0" max="10" id="ndw-soreness" value="'+esc(d.soreness??'')+'"></label><label>Mức mệt (0–10)<input type="number" min="0" max="10" id="ndw-fatigue" value="'+esc(d.fatigue??'')+'"></label><label>Mức đau bất thường (0–10)<input type="number" min="0" max="10" id="ndw-pain" value="'+esc(d.pain??'')+'"></label></div><button class="ndw-primary" data-action="save-recovery">Lưu phục hồi</button><p class="ndw-note">Nếu xuất hiện đau ngực, ngất, khó thở bất thường hoặc đau cấp dữ dội, hãy dừng tập và tìm hỗ trợ y tế phù hợp. Điểm phục hồi là tín hiệu tự đánh giá, không phải chẩn đoán.</p>';
 }
 if(active==='progress'){
  const span=Number(root?.querySelector('#ndw-span')?.value)||7,m=metrics(span);
  const wk=(m.weights.length>=2)?(m.weights[m.weights.length-1][1]-m.weights[0][1]).toFixed(1):null;
  const mfull=m.done?fmt(m.kcalSum/m.done)+' kcal':'Chưa đủ dữ liệu';
  return '<h3>Báo cáo tiến trình</h3><label class="ndw-inline">Khoảng ngày <select id="ndw-span"><option value="7" '+(span===7?'selected':'')+'>7 ngày</option><option value="28" '+(span===28?'selected':'')+'>28 ngày</option><option value="90" '+(span===90?'selected':'')+'>90 ngày</option></select></label>'+
  '<div class="ndw-grid"><article><small>Ngày ghi đủ / '+span+' ngày</small><strong>'+m.done+'/'+span+'</strong></article><article><small>TB năng lượng / ngày ghi đủ</small><strong>'+(c.hideCalories?'Đã ẩn':mfull)+'</strong></article><article><small>Số set hoàn thành</small><strong>'+fmt(m.sets)+'</strong></article><article><small>Phút cardio ghi nhận</small><strong>'+fmt(m.minutes)+'</strong></article><article><small>Bước chân TB ('+m.stepsN+' ngày)</small><strong>'+(m.stepsN?fmt(m.steps/m.stepsN):'—')+'</strong></article><article><small>Giấc ngủ TB ('+m.sleepN+' ngày)</small><strong>'+(m.sleepN?(m.sleep/m.sleepN).toFixed(1)+' giờ':'—')+'</strong></article></div>'+
  '<h3>Cân nặng</h3><p>'+(wk!==null?'Thay đổi giữa hai lần cân đã ghi: '+(Number(wk)>0?'+':'')+wk+' kg ('+m.weights.length+' lần đo).':'Cần ít nhất 2 lần cân để xem chênh lệch.')+'</p>'+
  '<h3>Nhận xét dựa trên dữ liệu</h3><p class="ndw-note">'+(m.done<Math.min(span,10)?'Nhật ký ăn chưa đủ để rút ra xu hướng năng lượng. Không nên tự động giảm mục tiêu chỉ vì vài ngày cân nặng biến động.':'Dữ liệu ghi đủ đã có thể hỗ trợ đánh giá xu hướng, nhưng cần xét đồng thời cân nặng, sức mạnh, giấc ngủ và mức vận động.')+'</p>';
 }
 if(active==='settings'){
  const screen=c.screen||{};
  return '<h3>Quyền riêng tư và an toàn</h3><p class="ndw-note">Bạn quyết định các trường dữ liệu cần lưu. Dữ liệu ngày và hồ sơ được lưu offline, và có thể đồng bộ qua tài khoản Firebase nếu bạn bật đồng bộ của Nạp Đốt.</p>'+
  check('consentHealth','Tôi đồng ý lưu dữ liệu check-in, giấc ngủ, mỏi cơ và thông tin sàng lọc',!!c.consentHealth)+
  check('hideCalories','Ẩn năng lượng trong báo cáo của Trung tâm sức khỏe',!!c.hideCalories)+
  '<h3>Sàng lọc (tự nguyện)</h3><p class="ndw-note">Chỉ điền khi đã đồng ý lưu dữ liệu sức khỏe. Thông tin này giúp hạn chế khuyến nghị không phù hợp; không dùng để chẩn đoán.</p>'+
  screenKeys.map(k=>check('screen-'+k,flagText[k],!!screen[k])).join('')+
  '<h3>Định hướng cá nhân</h3><div class="ndw-fields"><label>Ưu tiên<select id="ndw-goal">'+[['balanced','Sức khỏe & duy trì thói quen'],['maintain','Giữ cân'],['fatloss','Giảm mỡ phù hợp'],['muscle','Tăng cơ'],['performance','Tăng hiệu suất']].map(([k,v])=>'<option value="'+k+'" '+(c.goal===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label>Dị ứng/thực phẩm cần tránh (tự nhập)<input id="ndw-allergy" maxlength="200" value="'+esc(c.allergies||'')+'" placeholder="VD: đậu phộng, hải sản"></label><label>Ngân sách ăn uống mỗi ngày (VND, tùy chọn)<input type="number" id="ndw-budget" min="0" max="10000000" value="'+esc(c.budget||'')+'"></label><label>Dụng cụ tập luyện<input id="ndw-gear" maxlength="200" value="'+esc(c.gear||'')+'" placeholder="Tạ đơn, dây kháng lực..."></label></div><button class="ndw-primary" data-action="save-settings">Lưu cài đặt</button>'+
  '<h3>Quyền dữ liệu</h3><p class="ndw-note">Dùng công cụ sao lưu, xuất và xóa tài khoản có sẵn trong phần Tài khoản của Nạp Đốt. Để xóa riêng dữ liệu nhật ký phục hồi, dùng nút sau; nhật ký ăn và tập giữ nguyên.</p><button class="ndw-secondary" data-action="clear-wellness">Xóa toàn bộ check-in sức khỏe và phục hồi</button>';
 }
 return '';
}
function render(){if(!root)return;root.querySelector('.ndw-tabs').innerHTML=tabs();root.querySelector('.ndw-body').innerHTML=sheetHTML();}
function open(tab='today'){active=tab;root=$('#ndw-overlay');if(!root)return;root.hidden=false;document.body.classList.add('ndw-open');render();root.querySelector('.ndw-close').focus();}
function close(){if(!root)return;root.hidden=true;document.body.classList.remove('ndw-open')}
function valid(...a){return a.every(x=>x!==null)}
function act(a){
 const q=id=>root.querySelector('#ndw-'+id),value=id=>q(id)?.value,number=(id,l,h)=>value(id)===''?null:num(value(id),l,h);
 const c=config(),d=todayWell(),p=profile();
 if(a==='save-settings'){
  const consent=root.querySelector('[data-key=consentHealth]').checked;
  const screen={};for(const k of screenKeys)screen[k]=consent&&!!root.querySelector('[data-key="screen-'+k+'"]').checked;
  const x={consentHealth:consent,screen,goal:value('goal'),allergies:value('allergy').trim(),budget:number('budget',0,1e7),gear:value('gear').trim(),hideCalories:root.querySelector('[data-key=hideCalories]').checked};
  saveConfig(x);render();notice('Đã lưu quyền và ưu tiên');return;
 }
 if(a==='save-check'){
  if(!c.consentHealth)return;saveWell({energy:number('energy',1,5),stress:number('stress',1,5),symptom:value('symptom'),note:value('check-note').trim()});render();notice('Đã ghi check-in');return;
 }
 if(a==='save-habits'){
  const habits=[0,1,2,3].filter(i=>root.querySelector('[data-key=h'+i+']')?.checked);saveWell({habits});notice('Đã lưu thói quen');return;
 }
 if(a==='save-nutrition'){
  const meals={};for(const k of ['b','l','d','s'])meals[k]=value('meal-'+k).trim();
  saveWell({mealPlan:meals,shopping:value('shop').trim()});notice('Đã lưu kế hoạch bữa ăn');return;
 }
 if(a==='save-water'){const n=number('water',250,7000);if(n===null){notice('Vui lòng nhập mục tiêu nước 250–7000 ml');return}saveConfig({waterGoal:n});notice('Đã lưu mục tiêu nước');return;}
 if(a==='save-training'){
  const trainingPlan={};for(let i=0;i<7;i++)trainingPlan[i]=value('plan-'+i).trim();
  saveConfig({trainingPlan});notice('Đã lưu lịch tập');return;
 }
 if(a==='save-session'){
  if(!c.consentHealth)return;const sessionRpe=number('rpe',1,10),rir=number('rir',0,10);if(value('rpe')!==''&&sessionRpe===null||value('rir')!==''&&rir===null){notice('RPE 1–10; RIR 0–10');return}
  saveWell({sessionRpe,rir});notice('Đã lưu cảm nhận buổi tập');return;
 }
 if(a==='save-recovery'){
  if(!c.consentHealth)return;const fields={sleep:number('sleep',0,20),soreness:number('soreness',0,10),fatigue:number('fatigue',0,10),pain:number('pain',0,10)};
  for(const k of ['sleep','soreness','fatigue','pain'])if(value(k)!==''&&fields[k]===null){notice('Kiểm tra lại số liệu '+k);return}
  saveWell(fields);render();notice('Đã lưu giấc ngủ và phục hồi');return;
 }
 if(a==='go-gym'){close();location.hash='#gym';return}
 if(a==='clear-wellness'){
  if(!confirm('Xóa tất cả check-in, ngủ, phục hồi và kế hoạch bữa từng ngày? Nhật ký ăn/tập và hồ sơ cơ bản vẫn giữ.'))return;
  const b=bridge(),days=allDays();for(const [k,v] of Object.entries(days)){if(v.wellness){delete v.wellness;b.saveDay(k,v)}}
  saveConfig({screen:{},consentHealth:false});render();notice('Đã xóa dữ liệu sức khỏe bổ sung');
 }
}
function notice(msg){const n=root.querySelector('.ndw-status');n.textContent=msg;setTimeout(()=>{if(n.textContent===msg)n.textContent=''},3000);}
function renderEntry(){
 const b=bridge();if(!b)return;
 const el=$('#ndw-entry');
 if(el){const c=config(),d=todayWell();el.innerHTML='<div class="ndw-entry"><b>Trung tâm sức khỏe</b><p>Giấc ngủ · phục hồi · giáo án tuần · kế hoạch bữa ăn · báo cáo 7–90 ngày</p><div class="ndw-entry-row"><span>'+(d.sleep!=null?'Đã ghi ngủ '+d.sleep+' giờ':'Có thể ghi check-in hôm nay')+'</span><button type="button" data-open-wellness="today">Mở trung tâm</button></div>'+(flagged(c)?'<p class="ndw-warn">Cần tư vấn chuyên gia trước khi tự động thay đổi mức ăn hoặc tải tập.</p>':'')+'</div>';}
}
function setup(){
 if($('#ndw-overlay'))return;
 root=document.createElement('div');root.id='ndw-overlay';root.className='ndw-overlay';root.hidden=true;root.innerHTML='<div class="ndw-dialog" role="dialog" aria-modal="true" aria-label="Trung tâm sức khỏe"><header class="ndw-header"><div><strong>Trung tâm sức khỏe</strong><small>Nạp Đốt · Theo dõi có trách nhiệm</small></div><button type="button" class="ndw-close" aria-label="Đóng">×</button></header><nav class="ndw-tabs" aria-label="Mục sức khỏe"></nav><div class="ndw-body"></div><div class="ndw-status" role="status" aria-live="polite"></div></div>';
 document.body.appendChild(root);
 root.addEventListener('click',e=>{if(e.target===root||e.target.closest('.ndw-close')){close();return}
  const tb=e.target.closest('[data-tab]');if(tb){active=tb.dataset.tab;render();return}
  const ac=e.target.closest('[data-action]');if(ac)act(ac.dataset.action);
 });
 root.addEventListener('change',e=>{if(e.target.id==='ndw-span'){const n=e.target.value;render();root.querySelector('#ndw-span').value=n;}});
 document.addEventListener('click',e=>{const t=e.target.closest('[data-open-wellness]');if(t)open(t.dataset.openWellness||'today')});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!root.hidden)close()});
 renderEntry();
}
window.NapWellness={renderEntry,open};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
