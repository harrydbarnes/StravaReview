import {duration} from "../utils/duration";
import React from "react";
import { useState } from 'react';
import PropTypes from 'prop-types';



const metrics = {
  Sessions: m => m.count,
  Days: m => m.activeDays,
  Distance: m => m.distance,
  Time: m => m.time
};

export function Year({months, onInspect}) {
  const [metric,setMetric] = useState('Sessions');
  const [selected,setSelected] = useState(null);
  const values = months.map(metrics[metric]);
  const peak = Math.max(...values);
  const i = selected ?? values.indexOf(peak);
  const format = n => metric === 'Time' ? duration(n) : metric === 'Distance' ?
    (n/1000).toLocaleString('en-GB',{maximumFractionDigits:2})+' km' : n+' '+metric.toLowerCase();
  return <>
    <h2>{peak && values[i] === peak ? 'Peak volume.' : 'In the mix.'}</h2>
    <p aria-live="polite">{months[i].month} · {format(values[i])}</p>
    <div className="levels">{months.map((m,j) =>
      <button key={m.month} aria-label={m.month+', '+format(values[j])} aria-pressed={i===j}
        onClick={() => { setSelected(j); onInspect(); }}>
        <i style={{height: (values[j]/(peak || 1)*85)+'%'}}/>{m.month[0]}
      </button>)}</div>
    <div className="lenses">{Object.keys(metrics).filter(k => months.some(metrics[k])).map(k =>
      <button key={k} aria-pressed={metric===k} onClick={() => {
        setMetric(k); setSelected(null); onInspect();
      }}>{k}</button>)}</div>
    <p>Pick a measure or a month to pause and explore.</p>
  </>;
}
Year.propTypes = {months:PropTypes.array.isRequired,onInspect:PropTypes.func.isRequired};

export function Guess({daily,onInspect}) {
  const [choice,choose] = useState(null);
  const peak = Math.max(...daily);
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  return <>
    <h2>{choice === null ? 'Guess your day.' : daily[choice] === peak ? 'You called it.' : 'Plot twist.'}</h2>
    <p aria-live="polite">{choice === null ? 'Which day saw the most activity starts?' :
      days.filter((_,i) => daily[i] === peak).join(' / ')+' topped the week with '+peak+'.'}</p>
    <div className="week">{days.map((day,i) =>
      <button key={day} aria-pressed={choice===i} data-best={choice!==null && daily[i]===peak}
        onClick={() => { choose(i); onInspect(); }}>
        {day}<b>{choice===null ? '?' : daily[i]}</b>
      </button>)}</div>
    <p>{daily[5]+daily[6]} weekend starts · {daily.slice(0,5).reduce((a,b)=>a+b,0)} on weekdays</p>
  </>;
}
Guess.propTypes = {daily:PropTypes.array.isRequired,onInspect:PropTypes.func.isRequired};

