export function duration(seconds) {
  const minutes = Math.round(seconds/60);
  if (!minutes) return seconds + 's';
  return minutes < 60 ? minutes+'m' : Math.floor(minutes/60)+'h '+minutes%60+'m';
}
