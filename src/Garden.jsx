import React from "react";

function Sprig({ position }) {
  return (
    <g transform={position}>
      <path d="M0 92 Q-7 19 10 -90" />
      {[-54, -15, 26, 67].map((y, i) => (
        <g
          key={y}
          transform={
            "translate(" +
            (i < 2 ? 4 : 0) +
            " " +
            y +
            ") scale(" +
            (1 - i * 0.08) +
            ")"
          }
        >
          <path
            d="M0 0Q-48 1-51-43Q-12-39 0 0 M1 10Q8-30 51-29Q42 11 1 10"
            fill="#75a26a"
            fillOpacity=".34"
          />
          <path d="M0 0L-34-29M1 10L35-17" />
        </g>
      ))}
    </g>
  );
}
function Citrus({ position }) {
  return (
    <g transform={position} stroke="#c5792e">
      <circle r="72" fill="#f6b743" fillOpacity=".3" />
      <circle r="63" />
      {Array.from({ length: 9 }, (_, i) => (
        <g transform={"rotate(" + 40 * i + ")"} key={i}>
          <path
            d="M-2-10L-17-49Q-20-58 0-58T17-49L3-10Q0-5-2-10Z"
            fill="#ed9c3a"
            fillOpacity=".5"
          />
          <path d="M0-47L1-34 M-7-45L-6-40" />
        </g>
      ))}
    </g>
  );
}
function Tomato({ position }) {
  return (
    <g transform={position}>
      <g stroke="#bf5d3b">
        <path
          d="M0-45 C-94-80-100 59-17 65 Q-5 70 6 65 C87 78 103-76 0-45Z"
          fill="#ed7954"
          fillOpacity=".44"
        />
        <path d="M-38-26Q-67-4-43 37 M34-23Q68 20 29 53 M-53-22L-58-13 M-62-5L-63 9" />
      </g>
      <path
        d="M0-45Q-10-68 8-81L14-75Q-2-61 5-45L40-56L17-39L42-26L9-31L0-10L-8-32L-42-23L-19-40L-38-55Z"
        fill="#8ea77b"
      />
    </g>
  );
}
export default function Garden() {
  return (
    <div className="garden" aria-hidden="true">
      {[false, true].map((right) => (
        <svg
          key={String(right)}
          viewBox="0 0 310 670"
          fill="none"
          stroke="#387451"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <Sprig
            position={
              right
                ? "translate(217 535) rotate(-30) scale(1.35)"
                : "translate(68 207) rotate(30) scale(1.32)"
            }
          />
          <Sprig
            position={
              right
                ? "translate(84 210) rotate(-42) scale(.67)"
                : "translate(217 590) rotate(42) scale(.74)"
            }
          />
          <Tomato
            position={
              right
                ? "translate(218 120) rotate(22)"
                : "translate(103 491) rotate(-24) scale(1.12)"
            }
          />
          <Citrus
            position={
              right
                ? "translate(118 360) scale(1.12)"
                : "translate(217 330) scale(.78)"
            }
          />
          {[
            [166, 86],
            [86, 351],
            [220, 229],
            [56, 571],
            [245, 460],
            [169, 268],
          ].map(([x, y], i) => (
            <path
              key={i}
              transform={"translate(" + x + " " + y + ")"}
              d="M-7 0Q0 0 0-10Q0 0 7 0Q0 0 0 10Q0 0-7 0Z"
            />
          ))}
        </svg>
      ))}
    </div>
  );
}
