import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../www/index.html',import.meta.url),'utf8');
const wellness=readFileSync(new URL('../www/wellness.js',import.meta.url),'utf8');
const css=readFileSync(new URL('../www/wellness.css',import.meta.url),'utf8');

test('main app and wellness module have valid JavaScript syntax',()=>{
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
 assert.ok(scripts.length>=2,'expected main and native inline scripts');
 for(const [index,match] of scripts.entries())assert.doesNotThrow(()=>new Function(match[1]),'inline script '+index);
 assert.doesNotThrow(()=>new Function(wellness));
});
test('wellness is reachable from nutrition and training screens',()=>{
 for(const text of ['id="ndw-entry"','data-open-wellness="training"','wellness.css','wellness.js','window.NapDotBridge'])assert.ok(html.includes(text),text);
 assert.ok(css.includes('ndw-overlay'));
});
test('old profile and daily journal schema are preserved for wellness data',()=>{
 assert.match(html,/wellness:prof&&prof\.wellness\?prof\.wellness:\{\}/);
 assert.match(html,/!days\[k\]\.wellness/);
 assert.match(html,/getTotals:k=>totals/);
 assert.match(html,/getDayKey:\(\)=>day/);
});
test('critical safety guard and health warnings exist',()=>{
 assert.match(html,/safetyPause=age<18\|\|Object\.values\(healthScreen\)\.some\(Boolean\)/);
 assert.match(html,/goal=safetyPause\?0:rawGoal/);
 assert.match(wellness,/consentHealth/);
 assert.match(wellness,/eatingDisorder/);
 assert.ok(!html.includes('Đi bộ thêm khoảng '+ "'+fI(stepsFor(-left,e.w))"),'calorie compensation prompts must be removed');
 assert.ok(!html.includes('kg mỡ khoảng 7.700 kcal'),'fat forecast not shown as certain');
});
test('reporting distinguishes incomplete logs and preserves native logs',()=>{
 assert.match(wellness,/if\(d\.full\)done\+\+/);
 assert.match(wellness,/if\(d\.full&&b\)/);
 assert.match(wellness,/delete v\.wellness/);
 assert.match(wellness,/getDays\(\)/);
});
