const schoolDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Jerusalem'});

export function completionPercent({completed, published}) {
  return published > 0 ? Math.round(100 * completed / published) : null;
}

function graded(row) {
  return row.max_score > 0 && Number.isFinite(row.score) && !row.ungraded;
}

export function latestGrades(rows) {
  // The API returns newest first. The chart reads chronologically.
  return rows.filter(graded).slice(0, 12).reverse();
}

export function periodAverage(rows, {start, end}) {
  let sum = 0;
  let count = 0;
  for (const row of rows) {
    if (!graded(row) || !row.recorded_at) continue;
    const time = Date.parse(row.recorded_at);
    if (!Number.isFinite(time)) continue;
    const day = schoolDay.format(time);
    if (day < start || day > end) continue;
    sum += 100 * row.score / row.max_score;
    count++;
  }
  return count ? Math.round(sum / count) : null;
}
