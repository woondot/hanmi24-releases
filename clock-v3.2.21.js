"use strict";

const cities = [
  { key: "seoul", zone: "Asia/Seoul", color: "#d62738" },
  { key: "new-york", zone: "America/New_York", color: "#2465cc" },
].map((city) => ({
  ...city,
  clock: new Intl.DateTimeFormat("en-GB", {
    timeZone: city.zone, hour: "2-digit", minute: "2-digit",
    second: "2-digit", hourCycle: "h23",
  }),
  date: new Intl.DateTimeFormat("ko-KR", {
    timeZone: city.zone, year: "numeric", month: "2-digit",
    day: "2-digit", weekday: "short",
  }),
  dateNode: document.getElementById(city.key + "-date"),
  timeNode: document.getElementById(city.key + "-time"),
  drawing: document.getElementById(city.key + "-display").getContext("2d"),
}));

const dial = document.getElementById("clock-dial");
const hand = document.getElementById("clock-hand");
const digitSegments = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111];
const positions = [
  [0, -5, true], [3, -2.5, false], [3, 2.5, false],
  [0, 5, true], [-3, 2.5, false], [-3, -2.5, false], [0, 0, true],
];

function drawSegment(context, x, y, horizontal) {
  const points = horizontal
    ? [[-2.65, 0], [-1.8, -.8], [1.8, -.8], [2.65, 0], [1.8, .8], [-1.8, .8]]
    : [[0, -2.5], [.8, -1.4], [.8, 1.4], [0, 2.5], [-.8, 1.4], [-.8, -1.4]];
  context.beginPath();
  context.moveTo(x + points[0][0], y + points[0][1]);
  for (const [left, top] of points.slice(1)) context.lineTo(x + left, y + top);
  context.closePath();
  context.fill();
}

function drawDisplay(context, value, color) {
  if (!context) return;
  context.clearRect(0, 0, 360, 80);
  context.save();
  context.translate(180, 40);
  context.scale(6.5, 6.7);
  context.fillStyle = color;
  let x = -27.7;
  for (const symbol of value) {
    if (symbol === ":") {
      for (const y of [-2.4, 2.1]) {
        context.beginPath();
        context.arc(x + 1.15, y, .7, 0, Math.PI * 2);
        context.fill();
      }
      x += 2.5;
      continue;
    }
    const mask = digitSegments[Number(symbol)];
    const middle = x + 4.2 - (symbol === "1" ? 3 : 0);
    positions.forEach(([left, top, horizontal], index) => {
      if (mask & (1 << index)) drawSegment(context, middle + left, top, horizontal);
    });
    x += 8.4;
  }
  context.restore();
}

function formatDate(formatter, now) {
  const values = Object.fromEntries(formatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return values.year + "." + values.month + "." + values.day + " (" + values.weekday + ")";
}

const demoStart = Date.UTC(2026, 11, 16, 15);
const cycleMilliseconds = 24_000;
const demoStartedAt = performance.now();

function updateClock() {
  const elapsed = (performance.now() - demoStartedAt) % cycleMilliseconds;
  const now = new Date(demoStart + elapsed * 3600);
  const values = cities.map((city) => {
    const time = city.clock.format(now);
    const date = formatDate(city.date, now);
    if (city.dateNode.textContent !== date) city.dateNode.textContent = date;
    city.timeNode.textContent = time;
    city.timeNode.dateTime = now.toISOString();
    drawDisplay(city.drawing, time, city.color);
    return time.split(":").map(Number);
  });
  const [[seoulHour, minute, second], [newYorkHour]] = values;
  hand.style.setProperty("--hand-angle", (seoulHour * 15 + minute / 4 + second / 240) + "deg");
  const daylight = (seoulHour - newYorkHour + 24) % 24 === 13;
  const face = daylight ? "edt" : "est";
  if (dial.dataset.face !== face) {
    dial.dataset.face = face;
    dial.src = daylight ? "./hanmi24-clock-edt-v3.2.21.png" : "./hanmi24-clock-v3.2.21.png";
  }
}

updateClock();
setInterval(updateClock, 40);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateClock();
});
