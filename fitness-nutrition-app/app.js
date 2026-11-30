"use strict";
(function(){
const KEY="vitatrack-mvp-v1";
const FOOD_SEED=[
{id:"demo-rice",name:"Cơm trắng (minh họa)",kcal:130,protein:2.7,carbs:28.2,fat:.3,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-egg",name:"Trứng gà luộc (minh họa)",kcal:155,protein:12.6,carbs:1.1,fat:10.6,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-banana",name:"Chuối (minh họa)",kcal:89,protein:1.1,carbs:22.8,fat:.3,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-chicken",name:"Ức gà chín, không da (minh họa)",kcal:165,protein:31,carbs:0,fat:3.6,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-oats",name:"Yến mạch khô (minh họa)",kcal:389,protein:16.9,carbs:66.3,fat:6.9,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-tofu",name:"Đậu phụ (minh họa)",kcal:76,protein:8,carbs:1.9,fat:4.8,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-milk",name:"Sữa tươi không đường (minh họa)",kcal:61,protein:3.2,carbs:4.8,fat:3.3,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-beef",name:"Thịt bò nạc chín (minh họa)",kcal:217,protein:26.1,carbs:0,fat:11.8,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-apple",name:"Táo tươi (minh họa)",kcal:52,protein:.3,carbs:13.8,fat:.2,source:"Số liệu minh họa, chưa xác minh"},
{id:"demo-broccoli",name:"Bông cải xanh (minh họa)",kcal:34,protein:2.8,carbs:6.6,fat:.4,source:"Số liệu minh họa, chưa xác minh"}
];
const EXERCISES=[
{name:"Squat / Gánh đùi",kind:"resistance"},{name:"Deadlift / Kéo tạ",kind:"resistance"},
{name:"Bench press / Đẩy ngực",kind:"resistance"},{name:"Row / Kéo lưng",kind:"resistance"},
{name:"Shoulder press / Đẩy vai",kind:"resistance"},{name:"Lunge / Chùng chân",kind:"resistance"},
{name:"Plank / Giữ thân",kind:"resistance"},{name:"Đi bộ",kind:"cardio"},{name:"Chạy bộ",kind:"cardio"},
{name:"Đạp xe",kind:"cardio"},{name:"Yoga / Mobility",kind:"mobility"}
];
const blank=()=>({version:1,profile:{age:"",height:"",weight:"",sex:"",activity:"1.2",goal:"maintain",manualKcal:"",special:false,hideCalories:false},foods:[],meals:[],waters:[],workouts:[],weights:[],completeDates:[],dark:false});
function clean(v){return String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeNumber(x,min,max){let n=Number(x);return Number.isFinite(n)&&n>=min&&n<=max?n:null}
function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")}
function id(){return typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID():"x"+Date.now()+Math.random().toString(36).slice(2)}
function fmt(n,d=0){return Number(n||0).toLocaleString("vi-VN",{maximumFractionDigits:d})}
function normalize(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase()}
function load(){try{const o=JSON.parse(localStorage.getItem(KEY));if(!o||o.version!==1)return blank();const b=blank();for(const k of ["profile","foods","meals","waters","workouts","weights","completeDates","dark"]){if(Object.hasOwn(o,k))b[k]=o[k]}if(!b.profile||typeof b.profile!=="object")b.profile=blank().profile;for(const k of ["foods","meals","waters","workouts","weights","completeDates"])if(!Array.isArray(b[k]))b[k]=[];return b}catch(e){return blank()}}
let state=load();
const $=sel=>document.querySelector(sel);
const $$=sel=>Array.from(document.querySelectorAll(sel));
const dayFields=["#foodDate","#workoutDate"];
let shownDate=localDate();
function store(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch(e){toast("Không thể lưu. Bộ nhớ trình duyệt có thể đã đầy.");return false}}
let toastTimer;
function toast(message){const el=$("#notice");el.textContent=message;el.classList.add("visible");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("visible"),3600)}
function profileValid(){const p=state.profile;return safeNumber(p.age,18,100)!==null&&safeNumber(p.height,100,240)!==null&&safeNumber(p.weight,20,400)!==null&&["male","female"].includes(p.sex)}
function energy(){
 const p=state.profile;if(!profileValid()||p.special)return null;
 const sex=p.sex==="male"?5:-161;
 const rmr=10*Number(p.weight)+6.25*Number(p.height)-5*Number(p.age)+sex;
 const pal=Number(p.activity)||1.2;
 const tdee=rmr*pal;
 const manual=safeNumber(p.manualKcal,500,8000);
 const target=manual!==null?manual:tdee;
 return {rmr,tdee,target,method:manual!==null?"Tùy chỉnh bởi người dùng":"Ước tính duy trì (PAL × RMR)"};
}
function foodMap(){return [...FOOD_SEED,...state.foods]}
function totals(date){return state.meals.filter(x=>x.date===date).reduce((sum,item)=>{for(const k of ["kcal","protein","carbs","fat"])sum[k]+=Number(item[k]||0);return sum},{kcal:0,protein:0,carbs:0,fat:0})}
function caloriesVisible(){return !state.profile.hideCalories}
function dateOnly(x){return typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)}
function renderToday(){
 let t=totals(shownDate),e=energy(),visible=caloriesVisible();
 $("#setupNotice").hidden=!!e;
 $("#eaten").textContent=visible?fmt(t.kcal):"Ẩn";
 $("#goalEnergy").textContent=e&&visible?fmt(e.target)+" kcal":"—";
 $("#remainingEnergy").textContent=e&&visible?fmt(e.target-t.kcal)+" kcal":"—";
 $("#calorieRing").style.background=e&&visible?"conic-gradient(var(--brand) "+Math.max(0,Math.min(100,t.kcal/e.target*100))+"%,var(--line) 0%)":"conic-gradient(var(--line) 100%,var(--line) 0%)";
 $("#calorieRing").setAttribute("aria-label",visible?"Đã ghi "+fmt(t.kcal)+" kilocalo":"Chế độ ẩn calo");
 $("#dayStatus").textContent=state.completeDates.includes(shownDate)?"Đã xác nhận đủ nhật ký":"Nhật ký chưa hoàn tất";
 let prot=profileValid()?Math.round(Number(state.profile.weight)*1.6):null;
 let fat=e?Math.round(e.target*.28/9):null;
 let carb=e&&prot!==null&&fat!==null?Math.max(0,Math.round((e.target-4*prot-9*fat)/4)):null;
 $("#macroBars").innerHTML=[["Protein",t.protein,prot,"#15a27b"],["Carbohydrate",t.carbs,carb,"#dfa34d"],["Chất béo",t.fat,fat,"#9781cc"]].map(row=>'<div><div class="macro-head"><strong>'+row[0]+'</strong><span>'+fmt(row[1],1)+' / '+(row[2]===null?"—":fmt(row[2]))+' g</span></div><div class="track"><div class="fill" style="background:'+row[3]+';width:'+(row[2]?Math.max(0,Math.min(100,row[1]/row[2]*100)):0)+'%"></div></div></div>').join("");
 const today=state.workouts.filter(x=>x.date===shownDate);
 $("#workoutCount").textContent=fmt(today.length);
 $("#workoutMinutes").textContent=fmt(today.reduce((s,x)=>s+Number(x.duration||0),0))+" phút";
 $("#waterSummary").textContent=fmt(state.waters.filter(x=>x.date===shownDate).reduce((s,x)=>s+Number(x.ml||0),0))+" ml";
}
function renderFoodChoices(){
 const q=normalize($("#foodSearch").value),matches=foodMap().filter(x=>normalize(x.name).includes(q)).slice(0,50);
 const prev=$("#foodChoice").value;
 $("#foodChoice").innerHTML=matches.length?matches.map(x=>'<option value="'+clean(x.id)+'">'+clean(x.name)+'</option>').join(""):'<option value="">Không tìm thấy món. Hãy tự tạo thực phẩm.</option>';
 if(matches.some(x=>x.id===prev))$("#foodChoice").value=prev;
 renderSelectedFood();
}
function renderSelectedFood(){const f=foodMap().find(x=>x.id===$("#foodChoice").value);$("#foodInfo").textContent=f?(caloriesVisible()?fmt(f.kcal,1)+" kcal / 100 g • ":"")+fmt(f.protein,1)+" g protein • "+fmt(f.carbs,1)+" g carb • "+fmt(f.fat,1)+" g fat • "+f.source:"Hãy chọn thực phẩm."}
function renderNutrition(){
 $("#foodDate").value=shownDate;renderFoodChoices();
 const items=state.meals.filter(x=>x.date===shownDate);
 $("#mealTotal").textContent=caloriesVisible()?fmt(totals(shownDate).kcal)+" kcal":"Chế độ ẩn calo";
 $("#mealList").innerHTML=items.length?items.map(x=>'<div class="item"><div><strong>'+clean(x.name)+'</strong><span class="muted">'+clean(x.meal)+' · '+fmt(x.grams,0)+' g · '+fmt(x.protein,1)+'P / '+fmt(x.carbs,1)+'C / '+fmt(x.fat,1)+'F</span></div><div class="item-right"><strong>'+(caloriesVisible()?fmt(x.kcal)+" kcal":"Đã ghi")+'</strong><button class="delete" data-delete="meals" data-id="'+clean(x.id)+'" aria-label="Xóa món '+clean(x.name)+'">×</button></div></div>').join(""):'<p class="empty">Chưa có món ăn nào được ghi cho ngày này.</p>';
 $("#completeFoodDay").checked=state.completeDates.includes(shownDate);
 const waters=state.waters.filter(x=>x.date===shownDate);
 $("#waterDetail").textContent="Đã ghi "+fmt(waters.reduce((s,x)=>s+x.ml,0))+" ml trong ngày.";
 $("#waterList").innerHTML=waters.length?waters.map(x=>'<div class="item"><div><strong>'+fmt(x.ml)+' ml</strong><span class="muted">Lúc '+clean(x.time||"")+'</span></div><button class="delete" data-delete="waters" data-id="'+clean(x.id)+'" aria-label="Xóa lần ghi nước">×</button></div>').join(""):'<p class="empty">Chưa ghi nước uống.</p>';
}
function renderTraining(){
 $("#workoutDate").value=shownDate;
 const matches=state.workouts.filter(x=>x.date===shownDate);
 $("#workoutList").innerHTML=matches.length?matches.map(x=>'<div class="item"><div><strong>'+clean(x.exercise)+'</strong><span class="muted">'+(x.kind==="resistance"?fmt(x.sets)+" hiệp × "+fmt(x.reps)+" lần × "+fmt(x.kg,1)+" kg · ":"")+fmt(x.duration)+" phút"+(x.rpe?" · RPE "+clean(x.rpe):"")+'</span></div><button class="delete" data-delete="workouts" data-id="'+clean(x.id)+'" aria-label="Xóa buổi tập">×</button></div>').join(""):'<p class="empty">Bạn chưa ghi buổi tập nào.</p>';
}
function chartWeights(){
 const svg=$("#weightChart"),arr=state.weights.filter(x=>safeNumber(x.kg,20,400)!==null).slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(-16);
 if(!arr.length){svg.innerHTML='<text x="275" y="110" text-anchor="middle" fill="currentColor" opacity=".6" font-size="16">Chưa có dữ liệu cân nặng</text>';$("#weightTrend").textContent="";return}
 const vals=arr.map(x=>Number(x.kg)),lo=Math.min(...vals)-1,hi=Math.max(...vals)+1,diff=Math.max(hi-lo,1);
 const coords=arr.map((x,i)=>({x:40+(arr.length===1?235:i*470/(arr.length-1)),y:180-(Number(x.kg)-lo)/diff*140}));
 const line=coords.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join(" ");
 svg.innerHTML='<line x1="35" y1="180" x2="520" y2="180" stroke="#9ba9a3" opacity=".5"/><line x1="35" y1="40" x2="35" y2="180" stroke="#9ba9a3" opacity=".5"/><path d="'+line+'" fill="none" stroke="#31a48e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'+coords.map(p=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="#31a48e" stroke="white" stroke-width="2"/>').join("")+'<text x="40" y="25" fill="currentColor" font-size="13">'+fmt(hi,1)+' kg</text><text x="40" y="201" fill="currentColor" font-size="13">'+clean(arr[0].date)+'</text><text x="520" y="201" text-anchor="end" fill="currentColor" font-size="13">'+clean(arr[arr.length-1].date)+'</text>';
 $("#weightTrend").textContent="Hiển thị "+arr.length+" lần đo gần nhất. Đây là ghi nhận, không phải chẩn đoán.";
}
function renderProgress(){
 const items=state.weights.slice().sort((a,b)=>b.date.localeCompare(a.date));
 $("#weightList").innerHTML=items.length?items.slice(0,12).map(x=>'<div class="item"><div><strong>'+fmt(x.kg,1)+' kg</strong><span class="muted">'+clean(x.date)+'</span></div><button class="delete" data-delete="weights" data-id="'+clean(x.id)+'" aria-label="Xóa cân nặng">×</button></div>').join(""):'<p class="empty">Chưa có số đo.</p>';
 chartWeights();
 let dates=Array.from({length:7},(_,i)=>{let d=new Date(shownDate+"T12:00:00");d.setDate(d.getDate()-i);return localDate(d)});
 let meals=state.meals.filter(x=>dates.includes(x.date)),workouts=state.workouts.filter(x=>dates.includes(x.date)),done=dates.filter(x=>state.completeDates.includes(x));
 let average=done.length?done.reduce((s,x)=>s+totals(x).kcal,0)/done.length:null;
 const stats=[["Ngày ghi đủ",done.length+" / 7"],["Buổi tập",String(workouts.length)],["Phút tập",fmt(workouts.reduce((s,x)=>s+x.duration,0))],["TB kcal/ngày đủ",caloriesVisible()?(average===null?"—":fmt(average)):"Ẩn"],["Số món ghi",fmt(meals.length)],["Số lần cân",fmt(state.weights.filter(x=>dates.includes(x.date)).length)]];
 $("#weeklySummary").innerHTML=stats.map(x=>'<div class="stat"><strong>'+clean(x[1])+'</strong><span>'+clean(x[0])+'</span></div>').join("");
}
function renderProfile(){
 const f=$("#profileForm"),p=state.profile;
 for(const name of ["age","height","weight","sex","activity","goal","manualKcal"]){if(f.elements[name])f.elements[name].value=p[name]??""}
 f.elements.special.checked=!!p.special;f.elements.hideCalories.checked=!!p.hideCalories;
 const e=energy();
 $("#profileNumbers").innerHTML=e?'<div class="item"><strong>RMR ước tính</strong><strong>'+(caloriesVisible()?fmt(e.rmr)+" kcal":"Ẩn")+'</strong></div><div class="item"><strong>TDEE ước tính</strong><strong>'+(caloriesVisible()?fmt(e.tdee)+" kcal":"Ẩn")+'</strong></div><div class="item"><strong>Mục tiêu đang dùng</strong><strong>'+(caloriesVisible()?fmt(e.target)+" kcal":"Ẩn")+'</strong></div><p class="helper">'+clean(e.method)+'. Mục tiêu giảm/tăng được lưu như định hướng, không áp thâm hụt hay thặng dư tự động.</p>':'<p class="empty">Chưa đủ dữ liệu hoặc thuộc nhóm cần đánh giá chuyên môn. Không đưa mục tiêu calo tự động.</p>';
}
function updateDate(date){if(!dateOnly(date))return;shownDate=date;renderAll()}
function renderAll(){
 $("#dateCaption").textContent=new Date(shownDate+"T12:00:00").toLocaleDateString("vi-VN",{weekday:"long",day:"2-digit",month:"long",year:"numeric"});
 document.body.classList.toggle("dark",!!state.dark);
 renderToday();renderNutrition();renderTraining();renderProgress();renderProfile();
}
function goto(name){if(!["today","nutrition","training","progress","profile"].includes(name))return;
 $$(".view").forEach(x=>x.classList.toggle("active",x.id===name));
 $$(".nav-item").forEach(x=>{x.classList.toggle("active",x.dataset.goto===name);x.setAttribute("aria-current",x.dataset.goto===name?"page":"false")});
 window.scrollTo({top:0,behavior:"smooth"});
}
function changed(){if(store())renderAll()}
document.addEventListener("click",e=>{
 const nav=e.target.closest("[data-goto]");if(nav){goto(nav.dataset.goto);return}
 const del=e.target.closest("[data-delete]");
 if(del){const collection=del.dataset.delete;if(!["meals","waters","workouts","weights"].includes(collection))return;state[collection]=state[collection].filter(x=>x.id!==del.dataset.id);changed();toast("Đã xóa bản ghi.");}
});
$("#foodSearch").addEventListener("input",renderFoodChoices);
$("#foodChoice").addEventListener("change",renderSelectedFood);
$("#foodForm").addEventListener("submit",e=>{
 e.preventDefault();const f=foodMap().find(x=>x.id===$("#foodChoice").value),g=safeNumber($("#foodGrams").value,1,5000);if(!f||g===null)return toast("Chọn món và khối lượng hợp lệ.");
 const m=g/100;state.meals.push({id:id(),date:shownDate,foodId:f.id,name:f.name,grams:g,meal:$("#mealType").value,kcal:f.kcal*m,protein:f.protein*m,carbs:f.carbs*m,fat:f.fat*m,source:f.source,createdAt:new Date().toISOString()});
 state.completeDates=state.completeDates.filter(x=>x!==shownDate);changed();toast("Đã ghi món ăn.");});
$("#customFoodForm").addEventListener("submit",e=>{
 e.preventDefault();const name=$("#customName").value.trim();const values=[["customKcal",1000],["customProtein",100],["customCarbs",100],["customFat",100]].map(([key,max])=>safeNumber($("#"+key).value,0,max));if(!name||values.some(x=>x===null))return toast("Kiểm tra lại thông tin dinh dưỡng.");
 const f={id:id(),name,kcal:values[0],protein:values[1],carbs:values[2],fat:values[3],source:"Tự nhập bởi người dùng"};
 state.foods.push(f);$("#customFoodForm").reset();$("#foodSearch").value=name;changed();$("#foodChoice").value=f.id;renderSelectedFood();toast("Đã tạo món cá nhân.");});
$("#completeFoodDay").addEventListener("change",e=>{if(e.target.checked){if(!state.completeDates.includes(shownDate))state.completeDates.push(shownDate)}else state.completeDates=state.completeDates.filter(x=>x!==shownDate);changed()});
$("#waterForm").addEventListener("submit",e=>{e.preventDefault();const ml=safeNumber($("#waterAmount").value,1,3000);if(ml===null)return;state.waters.push({id:id(),date:shownDate,ml,time:new Date().toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})});changed();toast("Đã ghi nước uống.")});
$("#exerciseChoice").innerHTML=EXERCISES.map((x,i)=>'<option value="'+i+'">'+clean(x.name)+'</option>').join("");
$("#workoutForm").addEventListener("submit",e=>{
 e.preventDefault();let i=Number($("#exerciseChoice").value),ex=EXERCISES[i];
 const sets=safeNumber($("#workoutSets").value,1,30),reps=safeNumber($("#workoutReps").value,1,200),kg=safeNumber($("#workoutKg").value,0,1000),duration=safeNumber($("#workoutDuration").value,1,720);
 if(!ex||[sets,reps,kg,duration].some(x=>x===null))return toast("Kiểm tra số hiệp, số lần, mức tạ và thời lượng.");
 state.workouts.push({id:id(),date:shownDate,exercise:ex.name,kind:ex.kind,sets,reps,kg,duration,rpe:$("#workoutRpe").value,createdAt:new Date().toISOString()});changed();toast("Đã ghi buổi tập.");
});
$("#weightForm").addEventListener("submit",e=>{e.preventDefault();let kg=safeNumber($("#weightEntry").value,20,400);if(kg===null)return toast("Cân nặng không hợp lệ.");state.weights.push({id:id(),date:shownDate,kg});changed();$("#weightEntry").value="";toast("Đã ghi cân nặng.")});
$("#profileForm").addEventListener("submit",e=>{
 e.preventDefault();let f=e.target,p={};
 for(const key of ["age","height","weight","sex","activity","goal","manualKcal"])p[key]=f.elements[key].value;
 p.special=f.elements.special.checked;p.hideCalories=f.elements.hideCalories.checked;
 if(safeNumber(p.age,18,100)===null||safeNumber(p.height,100,240)===null||safeNumber(p.weight,20,400)===null||!["male","female"].includes(p.sex))return toast("Hồ sơ cần dữ liệu người trưởng thành hợp lệ.");
 if(p.manualKcal!==""&&safeNumber(p.manualKcal,500,8000)===null)return toast("Mức calo tùy chỉnh ngoài phạm vi nhập.");
 state.profile=p;changed();toast(p.special?"Đã lưu hồ sơ. Hãy trao đổi chuyên gia trước khi đặt mục tiêu năng lượng.":"Đã lưu hồ sơ và ước tính duy trì.");
});
for(const key of dayFields)$(key).addEventListener("change",e=>updateDate(e.target.value));
$("#themeBtn").addEventListener("click",()=>{state.dark=!state.dark;changed()});
$("#exportBtn").addEventListener("click",()=>{const data=JSON.stringify(state,null,2),blob=new Blob([data],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="vitatrack-backup-"+localDate()+".json";document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast("Đã xuất file JSON.")});
$("#importInput").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>4*1024*1024){toast("Tệp quá lớn, tối đa 4 MB.");e.target.value="";return}try{
 const obj=JSON.parse(await file.text());if(!obj||obj.version!==1||!obj.profile||!["foods","meals","waters","workouts","weights","completeDates"].every(k=>Array.isArray(obj[k])))throw Error("Định dạng không hợp lệ");
 for(const k of ["foods","meals","waters","workouts","weights"])if(obj[k].length>10000)throw Error("Quá nhiều bản ghi");
 if(!confirm("Nhập bản sao lưu sẽ thay thế toàn bộ dữ liệu hiện tại trên thiết bị này. Tiếp tục?"))return;
 state={...blank(),...obj};changed();toast("Nhập dữ liệu thành công.");
 }catch(err){toast("Không thể nhập JSON: "+err.message)}finally{e.target.value=""}});
$("#clearBtn").addEventListener("click",()=>{if(!confirm("Xóa vĩnh viễn tất cả dữ liệu VitaTrack trên trình duyệt này?"))return;state=blank();changed();toast("Đã xóa dữ liệu trên thiết bị.")});
if("serviceWorker" in navigator&&location.protocol!=="file:")window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
renderAll();
})();