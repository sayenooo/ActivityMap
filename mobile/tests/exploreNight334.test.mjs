import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NIGHT334} from '../activityMapTheme108.ts';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const app=read('../App.tsx'),card=read('../ExploreActivityCard.tsx');
function lum(hex){const v=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function contrast(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('night palette readable on dark surfaces and selected controls',()=>{for(const bg of [NIGHT334.canvas,NIGHT334.surface,NIGHT334.control,NIGHT334.search])for(const fg of [NIGHT334.text,NIGHT334.muted,NIGHT334.accent])assert.ok(contrast(fg,bg)>=4.5);assert.ok(contrast(NIGHT334.onAccent,NIGHT334.accent)>=4.5);assert.ok(contrast(NIGHT334.greenText,NIGHT334.greenSurface)>=4.5);assert.ok(contrast(NIGHT334.noticeText,NIGHT334.notice)>=4.5)});
test('Explore opts into night cards; organizer preview can match Explore when explicitly opted in',()=>{assert.ok(app.includes('now={discoveryNow} night334'));assert.ok(card.includes('night334 ? nightCardStyles334 : baseCardStyles334'));assert.ok(app.includes("(screen==='explore'&&!selected)||screen==='joined'||screen==='calendar'"));assert.ok(app.includes("dark178={screen==='chats'||screen==='explore'||screen==='joined'||screen==='calendar'||screen==='organize'||screen==='profile'}"))});
