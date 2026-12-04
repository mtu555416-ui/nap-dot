import {VERSION,restingEnergy,energyEstimate,portionNutrients,macroEnergy,exerciseCalories,weightTrend,readiness,weeklySummary,trainingPlan,coachRules} from './health-core.mjs';

const KEY='dd-health';
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','"':'&quot;',"'":'&#39;'}[c]));
const safeNumber=(n,f=0)=>Number.isFinite(Number(n))?Number(n):f;
const nfmt=(n,d=0)=>Number(n).toLocaleString('vi-VN',{maximumFractionDigits:d});
const get=(key,fallback)=>{try{const s=localStorage.getItem(key);return s?JSON.parse(s):fallback}catch{return fallback}};
const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const today=()=>dayKey(new Date());
const copy=o=>JSON.parse(JSON.stringify(o));
const defaults=()=>({v:1,flags:{},checkins:{},habits:[{id:'water',label:'Uống nước theo nhu cầu'},{id:'move',label:'Vận động phù hợp'},{id:'sleep',label:'Giữ lịch ngủ đều'}],habitDone:{},training:{days:3,equipment:'gym',level:'beginner'},trainingDone:{},nutrition:{diet:'balanced',allergies:'',budget:'',cookTime:'30',avoidDairy:false},privacy:{hideEnergy:false}});
let state=Object.assign(defaults(),get(KEY,{}));
for(const k of ['flags','checkins','habitDone','training','trainingDone','nutrition','privacy'])if(!state[k]||typeof state[k]!=='object')state[k]=defaults()[k];
if(!Array.isArray(state.habits))state.habits=defaults().habits;
let currentDate=today(),currentPage='today';
const prof=()=>get('dd-prof',null);
const days=()=>get('dd-days',{});
const logFor=k=>days()[k]||{};
const currentCheckin=()=>state.checkins[currentDate]||{};
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));return true}
  catch{alert('Thiết bị đã hết dung lượng lưu. Hãy xuất dữ liệu trước khi tiếp tục.');return false}
}
const row=(label,value)=>'<div class="row"><span class="muted">'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const metric=(label,value,description='')=>'<div class="card"><p class="eyebrow">'+esc(label)+'</p><div class="metric">'+esc(value)+'</div>'+(description?'<p class="note">'+esc(description)+'</p>':'')+'</div>';
const card=(title,body)=>'<section class="card"><h2>'+esc(title)+'</h2>'+body+'</section>';
const dateNav=()=>'<div class="row" style="margin:2px 0 14px"><button class="btn secondary" data-action="prev" type="button" aria-label="Ngày trước">‹</button><b>'+new Date(currentDate+'T12:00:00').toLocaleDateString('vi-VN',{weekday:'long',day:'numeric',month:'long'})+'</b><button class="btn secondary" data-action="next" type="button" '+(currentDate>=today()?'disabled':'')+' aria-label="Ngày sau">›</button></div>';
const formField=(label,name,type,value='',opts='')=>'<label class="field">'+esc(label)+'<input name="'+esc(name)+'" type="'+esc(type)+'" value="'+esc(value)+'" '+opts+'></label>';
const yesCheck=(name,label,checked)=>'<label class="check"><input type="checkbox" name="'+esc(name)+'" '+(checked?'checked':'')+'><span>'+esc(label)+'</span></label>';
const btn=(label,action,secondary=false)=>'<button class="btn'+(secondary?' secondary':'')+'" data-action="'+esc(action)+'" type="button">'+esc(label)+'</button>';
const notice=s=>'<p class="note">'+esc(s)+'</p>';
function renderToday(){
  const p=prof(),d=logFor(currentDate),check=state.checkins[currentDate]||{},week=weeklySummary(days(),currentDate),screen=state.privacy.hideEnergy;
  let est=p?energyEstimate({...p,goalAdjust:p.gym?0:p.goal},state.flags):null;
  const guidance=coachRules({flags:state.flags,checkin:check,weekly:week});
  const status=readiness(check);
  const date=dateNav();
  let html=date+'<div class="cards">'+metric('Nhật ký bữa ăn',(d.e||[]).length+' món',d.full?'Đã xác nhận ghi đủ':'Chưa xác nhận ghi đủ ngày')
    +metric('Buổi vận động tuần',week.workoutDays+'/7',week.sets+' hiệp tạ ghi trong sổ')
    +metric('Nước hôm nay',(d.wa!=null?nfmt(d.wa/1000,2)+' L':'—'),'Từ nhật ký chính')
    +metric('Bước chân',(d.st!=null?nfmt(d.st):'—'),'Không cộng với cardio bị trùng')+'</div>';
  if(est&&est.ok){
    html+=card('Năng lượng nền (ước tính)',row('RMR',screen?'Đã ẩn':nfmt(est.rmr)+' kcal/ngày')
      +row('TDEE tham khảo',screen?'Đã ẩn':nfmt(est.tdee)+' kcal/ngày')
      +row('Mục tiêu nền',screen?'Đã ẩn':nfmt(est.target)+' kcal/ngày')
      +'<p class="note">'+esc(est.explanation)+'</p>'
      +(est.requiresReview?'<p class="caution">Cần chuyên gia rà soát mục tiêu trước khi áp dụng.</p>':'')
      +'<p class="note">Ứng dụng chính có logic tính theo bài tập, số bước và dữ liệu lịch sử. Hai phương pháp khác nhau nên số không nhất thiết bằng nhau. Không cộng hai tổng TDEE.</p>');
  }else html+=card('Hồ sơ năng lượng','<p class="muted">Mở nhật ký chính và nhập tuổi, chiều cao, cân nặng để có ước tính.</p><a class="btn secondary" href="./index.html#diary">Nhập hồ sơ</a>');
  html+=card('Khả năng phục hồi','<p class="'+(status.level==='stop'?'danger':status.level==='normal'?'safe':'caution')+'"><strong>'+esc(status.title)+'</strong></p><p>'+esc(status.detail)+'</p>'+btn('Ghi nhận giấc ngủ và sức khỏe','checkin'));
  html+=card('Gợi ý theo quy tắc an toàn','<div class="stack">'+guidance.map(x=>'<p class="note">• '+esc(x)+'</p>').join('')+'</div><p class="note">Đây là quy tắc offline, không phải phản hồi của mô hình AI và không chẩn đoán bệnh.</p>');
  html+=card('Thói quen hôm nay',renderHabits());
  html+=card('Đi tới các công cụ','<div class="actions"><a class="btn" href="./index.html#diary">Ghi món ăn</a><a class="btn secondary" href="./index.html#gym">Ghi hiệp tập</a><a class="btn secondary" href="./index.html#search">Tra thực phẩm</a></div>');
  return html;
}
function renderHabits(){
  const done=state.habitDone[currentDate]||{};
  const list=state.habits.map(h=>'<label class="check"><input type="checkbox" data-habit="'+esc(h.id)+'" '+(done[h.id]?'checked':'')+'><span>'+esc(h.label)+'</span></label>').join('');
  return list+'<form id="habitForm" class="actions" style="margin-top:12px"><label class="field" style="flex:1"><span class="muted">Thói quen của riêng bạn</span><input name="habit" maxlength="80" required placeholder="Ví dụ: chuẩn bị bữa trưa"></label><button class="btn secondary" type="submit">+ Thêm</button></form>';
}
function renderCheckin(){
  const c=currentCheckin(),r=readiness(c);
  return dateNav()+card('Check-in trước buổi tập','<form id="checkinForm" class="stack"><div class="fields">'
    +formField('Đã ngủ (giờ)','sleepHours','number',c.sleepHours??'', 'min="0" max="24" step="0.25" inputmode="decimal"')
    +'<label class="field">Mức năng lượng (1 thấp – 5 cao)<select name="energy"><option value="">Chưa nhập</option>'+[1,2,3,4,5].map(x=>'<option value="'+x+'" '+(Number(c.energy)===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
    +'<label class="field">Stress (1 thấp – 5 cao)<select name="stress"><option value="">Chưa nhập</option>'+[1,2,3,4,5].map(x=>'<option value="'+x+'" '+(Number(c.stress)===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
    +'<label class="field">Đau cơ (1 ít – 5 nhiều)<select name="soreness"><option value="">Chưa nhập</option>'+[1,2,3,4,5].map(x=>'<option value="'+x+'" '+(Number(c.soreness)===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
    +'</div><div>'+yesCheck('newInjury','Có chấn thương mới hoặc đau bất thường',c.newInjury)
    +yesCheck('chestPain','Đau ngực khi vận động',c.chestPain)
    +yesCheck('fainted','Đã ngất hoặc gần ngất',c.fainted)
    +yesCheck('severeBreathlessness','Khó thở bất thường/nghiêm trọng',c.severeBreathlessness)
    +yesCheck('severePain','Đau dữ dội',c.severePain)+'</div><button class="btn" type="submit">Lưu check-in</button></form>')
    +card('Đánh giá hiện tại','<strong class="'+(r.level==='stop'?'danger':r.level==='normal'?'safe':'caution')+'">'+esc(r.title)+'</strong><p>'+esc(r.detail)+'</p><p class="note">Các dấu hiệu nguy hiểm cần xử trí phù hợp ngay, không chờ kết quả AI.</p>');
}
function renderTraining(){
  const status=readiness(currentCheckin());
  if(status.level==='stop')return dateNav()+card('Dừng đề xuất tập luyện','<p class="danger"><strong>'+esc(status.title)+'</strong></p><p>'+esc(status.detail)+'</p><p class="note">Giáo án tạm ẩn đến khi tình trạng được đánh giá và giải quyết.</p>');
  const opt=state.training,plan=trainingPlan(opt),done=state.trainingDone[currentDate]||{};
  let html=(status.level==='caution'?'<p class="error">Có chấn thương hoặc đau mới: nên được chuyên gia đánh giá trước khi áp dụng giáo án.</p>':'')+
    (status.level==='unknown'?'<p class="note">Chưa check-in phục hồi hôm nay; hãy đánh giá thể trạng trước buổi tập.</p>':'')+
    card('Giáo án nâng cao','<p>Siêu hiệp, mini-set, drop set, FST-7 và giáo án theo thể trạng, trình độ, giai đoạn tăng cơ / cắt nét / chuẩn bị thi đấu nằm ở tab Tập luyện của sổ tập chính.</p><a class="btn" href="./index.html#gym">Mở giáo án nâng cao</a>')+card('Thiết kế giáo án cơ bản','<form id="trainingForm" class="stack"><div class="fields"><label class="field">Số buổi/tuần<select name="days">'+[2,3,4].map(x=>'<option value="'+x+'" '+(Number(opt.days)===x?'selected':'')+'>'+x+' buổi</option>').join('')+'</select></label>'
    +'<label class="field">Thiết bị<select name="equipment"><option value="gym" '+(opt.equipment==='gym'?'selected':'')+'>Phòng gym</option><option value="home" '+(opt.equipment==='home'?'selected':'')+'>Tại nhà</option></select></label>'
    +'<label class="field wide">Kinh nghiệm<select name="level"><option value="beginner" '+(opt.level==='beginner'?'selected':'')+'>Người mới</option><option value="intermediate" '+(opt.level==='intermediate'?'selected':'')+'>Đã tập đều</option></select></label></div><button class="btn" type="submit">Tạo / cập nhật giáo án</button></form><p class="note">Không thay thế đánh giá chấn thương, chuyển động hoặc tư vấn trực tiếp với PT.</p>');
  html+='<h2 class="section-title">Lịch tập tham khảo</h2>';
  for(let i=0;i<plan.sessions.length;i++){const session=plan.sessions[i];html+=card(session.name,
    '<p class="note">'+esc(session.warmup)+'</p>'+session.exercises.map((ex,j)=>'<label class="check plan-ex"><input type="checkbox" data-exdone="'+i+'-'+j+'" '+(done[i+'-'+j]?'checked':'')+'><span><b>'+esc(ex.name)+'</b><small class="muted" style="display:block">'+esc(ex.move)+' · '+ex.sets+' hiệp × '+esc(ex.reps)+' · nghỉ '+ex.restSeconds+' giây</small></span></label>').join('')+'<p class="note">'+esc(session.cooldown)+'</p>');}
  return html+card('Theo dõi buổi tập','<p>Đánh dấu ở đây chỉ là kiểm tra kế hoạch, <strong>không</strong> được tính là hiệp tập thật hoặc calo đốt cháy. Ghi số kg, số lần và RPE trong sổ tập chính.</p><a class="btn" href="./index.html#gym">Mở sổ tập thật</a><p class="note">'+esc(plan.note)+'</p>');
}
const SAMPLE_MEALS=[
  {n:'Yến mạch nấu chuối',type:'breakfast',ingredients:['yến mạch','chuối','nước'],vegetarian:true,vegan:true,dairy:false},
  {n:'Bánh mì trứng và cà chua',type:'breakfast',ingredients:['bánh mì','trứng','cà chua'],vegetarian:true,vegan:false,dairy:false},
  {n:'Cơm đậu phụ rau luộc',type:'lunch',ingredients:['cơm','đậu phụ','rau cải','dầu ăn'],vegetarian:true,vegan:true,dairy:false},
  {n:'Cơm gà rau xanh',type:'lunch',ingredients:['cơm','thịt gà','rau xanh'],vegetarian:false,vegan:false,dairy:false},
  {n:'Bún cá rau thơm',type:'dinner',ingredients:['bún','cá','rau thơm','nước dùng'],vegetarian:false,vegan:false,dairy:false},
  {n:'Canh rau củ với đậu phụ và cơm',type:'dinner',ingredients:['rau củ','đậu phụ','cơm'],vegetarian:true,vegan:true,dairy:false},
  {n:'Sữa chua và trái cây',type:'snack',ingredients:['sữa chua','trái cây'],vegetarian:true,vegan:false,dairy:true}
];
function sampleMeals(p){
  // Allergy information is user supplied and incomplete; never declare a meal allergy-safe.
  if(p.allergies?.trim())return [];
  return SAMPLE_MEALS.filter(x=>(p.diet!=='vegan'||x.vegan)&&(p.diet!=='vegetarian'||x.vegetarian)&&(!p.avoidDairy||!x.dairy)).slice(0,6);
}
function renderNutrition(){
  const p=state.nutrition,allergy=!!p.allergies?.trim(),meals=sampleMeals(p);
  return card('Sở thích ăn uống','<form id="nutritionForm" class="stack"><div class="fields">'
    +'<label class="field">Chế độ<select name="diet"><option value="balanced" '+(p.diet==='balanced'?'selected':'')+'>Đa dạng</option><option value="vegetarian" '+(p.diet==='vegetarian'?'selected':'')+'>Ăn chay có trứng/sữa</option><option value="vegan" '+(p.diet==='vegan'?'selected':'')+'>Thuần thực vật</option></select></label>'
    +'<label class="field">Thời gian nấu (phút)<input name="cookTime" type="number" min="5" max="180" value="'+esc(p.cookTime||'30')+'"></label>'
    +'<label class="field wide">Ngân sách mỗi ngày (VNĐ, tùy chọn)<input name="budget" type="number" min="0" step="1000" value="'+esc(p.budget||'')+'" placeholder="Ví dụ: 100000"></label>'
    +'<label class="field wide">Dị ứng thực phẩm (ngăn cách bằng dấu phẩy)<textarea name="allergies" placeholder="Ví dụ: đậu phộng, tôm">'+esc(p.allergies||'')+'</textarea></label>'
    +'</div>'+yesCheck('avoidDairy','Muốn tránh thực phẩm chứa sữa',!!p.avoidDairy)
    +'<button class="btn" type="submit">Lưu sở thích</button></form><p class="note">Sở thích này lưu cục bộ. Dữ liệu nguồn thực phẩm gốc và nhãn vẫn cần được kiểm chứng.</p>')
    +card('Gợi ý bữa ăn mẫu '+(allergy?'— tạm ẩn do dị ứng':''),
      allergy?'<p class="error">Bạn đã khai báo dị ứng. App không tự xác nhận món ăn an toàn khi thiếu dữ liệu thành phần, cách nấu và nguy cơ nhiễm chéo. Hãy kiểm tra nhãn và hỏi người chế biến/chuyên gia trước khi chọn món.</p>':
      meals.map(x=>'<div class="check"><span><b>'+esc(x.n)+'</b><small class="muted" style="display:block">'+esc(x.ingredients.join(', '))+'</small></span></div>').join('')+'<p class="note">Chỉ là ý tưởng bữa ăn, chưa tính calo, định lượng, giá tiền hoặc vi chất. Mở công cụ món Việt để tính từng nguyên liệu.</p><a class="btn secondary" href="./index.html#search">Tính khẩu phần</a>')
    +card('Quản lý khẩu phần và macro','<p>Dùng nhật ký chính để chọn gram và nguồn dưỡng chất. Công thức tính chuẩn cho thực phẩm theo 100 g là lượng ăn × giá trị/100; dữ liệu thiếu khác giá trị 0.</p><div class="actions"><a class="btn" href="./index.html#search">Tra dữ liệu món</a><a class="btn secondary" href="./index.html#diary">Mở nhật ký</a></div>');
}
function renderProgress(){
  const all=days(),week=weeklySummary(all,currentDate),k=Object.keys(all).filter(x=>x<=currentDate).sort();
  const W=k.filter(x=>all[x]?.wt>0).map(x=>({date:x,kg:all[x].wt}));
  const trend=weightTrend(W).slice(-7);
  const last=trend.at(-1);
  const bars=Array.from({length:7},(_,i)=>{
    const d=new Date(currentDate+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-6+i);
    const key=d.toISOString().slice(0,10),v=(all[key]?.g?.ex||[]).reduce((s,x)=>s+(x.s||[]).filter(t=>Number(t[1])>0).length,0);
    return {label:key.slice(-2),v};
  });
  const max=Math.max(1,...bars.map(x=>x.v));
  return dateNav()+'<div class="cards">'+metric('Ngày ghi ăn đủ',week.completeDays+'/7','Ngày trống ≠ ăn 0 kcal')
    +metric('Số buổi vận động',week.workoutDays,'Trong 7 ngày')
    +metric('Số hiệp tập',week.sets,'Không gồm hiệp chưa hoàn thành')
    +metric('Thời gian cardio',week.cardioMinutes+' phút','Nhật ký hoạt động thủ công')+'</div>'
    +card('Hiệp tập trong 7 ngày','<div class="bar" role="img" aria-label="Số hiệp tập từng ngày: '+esc(bars.map(x=>x.v).join(', '))+'">'+bars.map(x=>'<span style="height:'+Math.max(3,x.v/max*100)+'%"><small>'+x.label+'</small></span>').join('')+'</div><p class="note">Số hiệp từ sổ tập gốc. Không đánh giá buổi nào tốt/xấu chỉ bằng số hiệp.</p>')
    +card('Xu hướng cân nặng',last?row('Cân gần nhất',nfmt(last.kg,1)+' kg')+row('Trung bình các mẫu trong 7 ngày',nfmt(last.movingAvg,2)+' kg')+row('Số lần cân trong cửa sổ',last.samples)+'<p class="note">Chỉ tính từ ngày có cân, không tự nội suy ngày thiếu. Chỉ nên kết luận xu hướng khi có đủ mẫu.</p>':'<p class="muted">Chưa có số cân. Thêm ở mục Hôm nay của nhật ký chính.</p>')
    +card('Chất lượng dữ liệu','<p>'+week.completeDays+' ngày xác nhận ăn đủ, '+week.weightSamples+' lần ghi cân trong tuần. Các báo cáo năng lượng chỉ nên tính trên ngày có nhật ký đủ; nếu thiếu dữ liệu, app không tự khuyên giảm khẩu phần.</p>'+btn('Đến nhật ký chính','openDiary'));
}
function renderPrivacy(){
  return card('An toàn và bảo mật',
    '<p class="note">Dữ liệu mới (check-in, sở thích, thói quen, giáo án) được lưu trong localStorage của thiết bị này, chưa đồng bộ lên Firebase. Không dùng chung tài khoản hoặc thiết bị nếu muốn giữ riêng tư.</p>'
    +'<form id="privacyForm" class="stack">'
    +yesCheck('pregnant','Mang thai (nếu áp dụng)',!!state.flags.pregnant)
    +yesCheck('breastfeeding','Đang cho con bú',!!state.flags.breastfeeding)
    +yesCheck('eatingDisorder','Có tiền sử rối loạn ăn uống hoặc đang cần hỗ trợ',!!state.flags.eatingDisorder)
    +yesCheck('clinicalCondition','Có tình trạng sức khỏe cần hướng dẫn chuyên môn',!!state.flags.clinicalCondition)
    +yesCheck('hideEnergy','Ẩn calo trong Trung tâm sức khỏe (không ảnh hưởng nhật ký chính)',!!state.privacy.hideEnergy)
    +'<button class="btn" type="submit">Lưu tùy chọn</button></form><p class="note">Cài đặt sàng lọc này chỉ điều chỉnh thông điệp trong Trung tâm sức khỏe, chưa chặn tính năng bên nhật ký chính. Người dùng thuộc nhóm đặc biệt cần chuyên gia tư vấn trước khi thay đổi ăn uống/tập luyện.</p>')
    +card('Quản lý dữ liệu','<div class="actions">'+btn('Xuất dữ liệu sức khỏe','export')+btn('Xóa dữ liệu sức khỏe','delete',true)+'</div><p class="note">Chỉ ảnh hưởng dữ liệu Trung tâm sức khỏe; nhật ký ăn, sổ tập và tài khoản Firebase nằm ở ứng dụng chính.</p><a class="btn secondary" href="./index.html#diary">Về ứng dụng chính</a>');
}
function render(){
  document.querySelectorAll('[data-page]').forEach(b=>{if(b.dataset.page===currentPage)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  const fn={today:renderToday,checkin:renderCheckin,training:renderTraining,nutrition:renderNutrition,progress:renderProgress,privacy:renderPrivacy}[currentPage]||renderToday;
  $('#healthContent').innerHTML=fn();
}
function navigate(page){currentPage=page;render();window.scrollTo({top:0,behavior:'instant'})}
document.addEventListener('click',e=>{
  const nav=e.target.closest('[data-page]');if(nav){navigate(nav.dataset.page);return}
  if(e.target.id==='privacyBtn'){navigate('privacy');return}
  const b=e.target.closest('[data-action]');if(!b)return;
  const a=b.dataset.action;
  if(['today','checkin','training','nutrition','progress','privacy'].includes(a)){navigate(a);return}
  if(a==='openDiary'){location.href='./index.html#diary';return}
  if(a==='prev'||a==='next'){
    const d=new Date(currentDate+'T12:00:00');d.setDate(d.getDate()+(a==='prev'?-1:1));const k=dayKey(d);
    if(k<=today())currentDate=k;render();return;
  }
  if(a==='export'){
    const data={app:'napdot-health',version:VERSION,exportedAt:new Date().toISOString(),health:copy(state),mainProfile:prof(),mainDays:days()};
    const obj=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(obj),link=document.createElement('a');
    link.href=url;link.download='napdot-health-'+today()+'.json';document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);return;
  }
  if(a==='delete'&&confirm('Xóa toàn bộ dữ liệu của Trung tâm sức khỏe trên thiết bị này? Nhật ký chính vẫn được giữ.')){
    localStorage.removeItem(KEY);state=defaults();navigate('today');
  }
});
document.addEventListener('change',e=>{
  const h=e.target.closest('[data-habit]');if(h){
    state.habitDone[currentDate]??={};state.habitDone[currentDate][h.dataset.habit]=h.checked;save();
  }
  const x=e.target.closest('[data-exdone]');if(x){
    state.trainingDone[currentDate]??={};state.trainingDone[currentDate][x.dataset.exdone]=x.checked;save();
  }
});
document.addEventListener('submit',e=>{
  const f=e.target;if(!f.id)return;const fd=new FormData(f);
  if(f.id==='habitForm'){
    e.preventDefault();const label=String(fd.get('habit')||'').trim().slice(0,80);if(!label)return;
    state.habits.push({id:'habit-'+Date.now(),label});if(save())render();return;
  }
  if(f.id==='checkinForm'){
    e.preventDefault();
    const n=k=>{const v=fd.get(k);return v==null||v===''?null:Number(v)};
    const sleep=n('sleepHours'),stress=n('stress'),energy=n('energy'),soreness=n('soreness');
    if(sleep!=null&&!(sleep>=0&&sleep<=24))return alert('Giấc ngủ: 0–24 giờ.');
    state.checkins[currentDate]={sleepHours:sleep,stress,energy,soreness,newInjury:fd.has('newInjury'),chestPain:fd.has('chestPain'),fainted:fd.has('fainted'),severeBreathlessness:fd.has('severeBreathlessness'),severePain:fd.has('severePain'),updatedAt:new Date().toISOString()};
    if(save())render();return;
  }
  if(f.id==='trainingForm'){
    e.preventDefault();state.training={days:Math.max(2,Math.min(4,Math.round(safeNumber(fd.get('days'),3)))),equipment:fd.get('equipment')==='home'?'home':'gym',level:fd.get('level')==='intermediate'?'intermediate':'beginner'};
    state.trainingDone={};if(save())render();return;
  }
  if(f.id==='nutritionForm'){
    e.preventDefault();
    state.nutrition={diet:['balanced','vegetarian','vegan'].includes(fd.get('diet'))?fd.get('diet'):'balanced',allergies:String(fd.get('allergies')||'').slice(0,500),budget:String(fd.get('budget')||'').slice(0,10),cookTime:String(fd.get('cookTime')||'30'),avoidDairy:fd.has('avoidDairy')};if(save())render();return;
  }
  if(f.id==='privacyForm'){
    e.preventDefault();state.flags={pregnant:fd.has('pregnant'),breastfeeding:fd.has('breastfeeding'),eatingDisorder:fd.has('eatingDisorder'),clinicalCondition:fd.has('clinicalCondition')};
    state.privacy.hideEnergy=fd.has('hideEnergy');if(save())render();return;
  }
});
render();
