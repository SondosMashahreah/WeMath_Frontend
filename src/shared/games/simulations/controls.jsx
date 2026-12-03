import { useRef, useState } from 'react';
import { clamp, pointInSvg } from './model.js';
export function Slider({ label, value, min, max, step = 1, onChange, unit = '' }) {
  return <label className="lab-slider"><span>{label}<output dir="ltr">{value}{unit}</output></span><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} /></label>;
}
export function Meter({ label, children, accent = false }) { return <div className={`lab-meter ${accent ? 'accent' : ''}`}><span>{label}</span><strong dir="ltr">{children}</strong></div>; }
export function Goal({ explore, success, children, onComplete }) {
  if (explore) return <div className="lab-insight"><span>✦ مساحة اكتشاف حرّة</span><p>{children}</p></div>;
  return <div className={`lab-goal ${success ? 'achieved' : ''}`}><span>{success ? '✓ وصلت إلى الهدف' : '◎ تحدّيك'}</span><p>{children}</p><button type="button" disabled={!success} onClick={onComplete}>تثبيت الاكتشاف ✦</button></div>;
}
export function Handle({ label, value, min, max, onChange, fromPoint, children, step = 1 }) {
  const dragging = useRef(false);
  const move = event => { const next = fromPoint(pointInSvg(event)); onChange(clamp(Math.round(next / step) * step, min, max)); };
  return <g className="lab-handle" role="slider" tabIndex={0} aria-label={label} aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
    onPointerDown={e => { e.preventDefault(); dragging.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); move(e); }}
    onPointerMove={e => { if (dragging.current) move(e); }} onPointerUp={e => { dragging.current = false; e.currentTarget.releasePointerCapture?.(e.pointerId); }} onPointerCancel={() => { dragging.current = false; }} onLostPointerCapture={() => { dragging.current = false; }}
    onKeyDown={e => { const delta = ['ArrowRight','ArrowUp'].includes(e.key) ? step : ['ArrowLeft','ArrowDown'].includes(e.key) ? -step : 0; if (delta || ['Home','End'].includes(e.key)) { e.preventDefault(); onChange(e.key === 'Home' ? min : e.key === 'End' ? max : clamp(value + delta,min,max)); } }}>{children}</g>;
}
export function Svg({ label, children, viewBox = '0 0 640 360', ...rest }) { return <svg className="lab-svg" viewBox={viewBox} aria-label={label} {...rest}>{children}</svg>; }
export function Grid({ x = 40, y = 20, width = 560, height = 300, step = 28 }) { return <g className="lab-grid-lines">{Array.from({ length: Math.floor(width/step)+1 },(_,i)=><line key={`x${i}`} x1={x+i*step} y1={y} x2={x+i*step} y2={y+height} />)}{Array.from({ length: Math.floor(height/step)+1 },(_,i)=><line key={`y${i}`} x1={x} y1={y+i*step} x2={x+width} y2={y+i*step} />)}</g>; }

// Pointer capture works for mouse, pen and touch; the button remains keyboard-operable.
export function DragPiece({ label, onDrop, children }) {
  const [position,setPosition]=useState(null),drag=useRef(false);
  return <><button type="button" className="lab-drag-piece" aria-label={label} onClick={()=>{if(!drag.current)onDrop();}} onPointerDown={e=>{e.preventDefault();drag.current=true;e.currentTarget.setPointerCapture?.(e.pointerId);setPosition({x:e.clientX,y:e.clientY});}} onPointerMove={e=>{if(drag.current)setPosition({x:e.clientX,y:e.clientY});}} onPointerUp={e=>{if(!drag.current)return;const target=document.elementFromPoint?.(e.clientX,e.clientY);if(target?.closest('[data-fraction-container]'))onDrop();setPosition(null);e.currentTarget.releasePointerCapture?.(e.pointerId);setTimeout(()=>{drag.current=false;},0);}} onPointerCancel={()=>{drag.current=false;setPosition(null);}}>{children}</button>{position&&<span className="lab-piece-ghost" aria-hidden="true" style={{left:position.x,top:position.y}}>{children}</span>}</>;
}
