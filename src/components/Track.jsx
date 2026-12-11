import React from "react";
import PropTypes from 'prop-types';

// A running track folded into a tape loop.
export default function Track({turn = 0}) {
  return <svg className="track" viewBox="0 0 340 160" aria-hidden="true">
    <g transform={`rotate(${turn} 170 80)`} fill="none" strokeWidth="5">
      {Array.from({length:10}, (_,i) => {
        const r = 16 + i*6;
        return <path key={i} stroke={['#cbff54','#ad9aff','#ff7452'][Math.floor(i/4)]}
          d={`M80 ${80-r} C160 ${80-r} 180 ${80+r} 260 ${80+r} a${r} ${r} 0 1 0 0 ${-2*r} C180 ${80-r} 160 ${80+r} 80 ${80+r} a${r} ${r} 0 1 1 0 ${-2*r}`}/>;
      })}
    </g>
  </svg>;
}
Track.propTypes = {turn: PropTypes.number};
