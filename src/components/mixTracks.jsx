import {duration} from "../utils/duration";
import React from 'react';
import Track from './Track';
import { Year, Guess } from './Mix';

const sportName = type => type.replace(/([a-z])([A-Z])/g, "$1 $2");

export function mixTracks(data) {
  const {totalActivities:n,activeDays,topSports,personalHighlights:habits,totalTime,spotlightActivity:longest} = data;
  const top = topSports[0];
  const tracks = [];
  function add(id,label,render,duration=8000) {
    const number = tracks.length+1;
    tracks.push({id,label,duration,component: props =>
      <article className="mix" data-tone={number%3}>
        <small>SPLIT TAPE  /  0{number}  +  {label}</small>
        {render(props)}
      </article>});
  }
  add('cut','First take',() => <>
    <Track turn={-9}/>
    <h2>{activeDays} {activeDays===1?'day':'days'}<br/>in motion.</h2>
    <p>{n} {n===1?'activity':'activities'} in {data.year}. {n>activeDays ? (n-activeDays)+' extra sessions on days you’d already logged one.' : 'Each on a day of its own.'}</p>
  </>);
  if (totalTime) add('runtime','Running time',() => <>
    <h2>Press play.</h2>
    <strong>{duration(totalTime)}</strong>
    <p>That’s your total moving time. Play it back one session at a time and the average lasts {duration(Math.round(totalTime/n))}.</p>
    <div className="spool" aria-hidden="true"/>
    {longest && <p>Longest track · {longest.name || longest.type} · {duration(longest.moving_time)}</p>}
  </>);
  if (top) add('mix','On repeat',() => <>
    <h2>{sportName(top.type)}</h2>
    <p>{top.count} of {n} starts · {Math.round(top.count/n*100)}% of your mix.</p>
    <ol>{topSports.map(s=><li key={s.type}><span>{sportName(s.type)} × {s.count}</span><b>{s.metricLabel==='Time'?duration(s.time):s.displayValue}</b>
      <i style={{width:100*s.count/n+'%'}}/></li>)}</ol>
  </>);
  if (data.totalDistance || data.elevation.total) add('miles','Long play',() => <>
    <h2>All stitched together.</h2>
    <strong>{data.totalDistance.toLocaleString('en-GB')} km</strong>
    <Track turn={9}/>
    <p>{data.elevation.total.toLocaleString('en-GB')} m climbed. {data.totalDistance>=42.195 && 'Your distance across all sports covers '+Math.floor(data.monthlyStats.reduce((sum,m)=>sum+m.distance,0)/42195)+' full marathon courses.'}</p>
  </>);
  add('guess','B-side quiz',props=><Guess daily={data.charts.daily} onInspect={props.onInspect}/>,12000);
  add('levels','Equaliser',props=><Year months={data.monthlyStats} onInspect={props.onInspect}/>,12000);
  if (habits.activeWeeks) add('habit','Encore',() => <>
    <h2>Back for more.</h2>
    <strong>{habits.activeWeeks} {habits.activeWeeks===1?'week':'weeks'}</strong>
    <p>With at least one start. You averaged {habits.sessionsPerActiveWeek} sessions in those weeks.</p>
    <div className="spool" aria-hidden="true"/>
    <p>Longest run of active weeks · {habits.longestWeeklyStreak}</p>
  </>);
  return tracks;
}
