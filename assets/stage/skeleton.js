import { ICON } from './icons.js';

const trailHtml = (stops, place, where) => `<ol class="st-trail" data-st="trail" aria-label="Where this lesson is in ${where}">${stops.map((s, i) => `<li class="${i < place ? 'st-past' : i === place ? 'st-here' : ''}"${i === place ? ' aria-current="step"' : ''}><span>${s}</span></li>`).join('')}</ol>
`;

const boxHtml = (tall, loader) => `<div class="st-box${tall ? ' st-tall' : ''}${loader ? ' st-wait' : ''}" data-st="box" aria-label="Play this lesson">
  <canvas data-st="gl" aria-hidden="true"></canvas>
  <canvas data-st="cv" role="img"></canvas>
  <div class="st-floats" data-st="floats" aria-hidden="true"></div>
  <div class="st-top" data-st="top">
    <div class="st-segs" data-st="segs" aria-hidden="true"></div>
    <div class="st-row"><span class="st-chip" data-st="chipL"></span><span class="st-rt"><span class="st-chip" data-st="chipR"></span><span class="st-vs" data-st="viewSeg" role="group" aria-label="View" hidden></span><button class="st-snd" data-st="snd" type="button"></button></span></div>
    <div class="st-tape" data-st="tape"></div>
  </div>
  <div class="st-sheet" data-st="sheet" hidden><button class="st-fold" data-st="fold" type="button"></button><div class="st-res" data-st="res" aria-live="polite"></div><p class="st-sr" data-st="said" aria-live="polite"></p></div>
  <div class="st-bot" data-st="bot" hidden>
    <div class="st-cap" data-st="cap"></div>
    <div class="st-ctl" data-st="ctl"></div>
    <div class="st-nav" data-st="nav"></div>
  </div>
  <div class="st-intro" data-st="intro">
    <p class="st-k" data-st="ik"></p>
    <h2 data-st="ih"></h2>
    <ul class="st-how" data-st="how"></ul>
    <p data-st="ip"></p>
    <div class="st-irow"><button class="st-b st-go" data-st="start" type="button">${ICON.play}Step inside</button><button class="st-b" data-st="watch0" type="button">${ICON.eye}Watch instead</button></div>
  </div>${loader}
</div>`;

// The stage as the generated page carries it, so the trail, the box and its loader are in the first paint and mountStage only wires them.
export const stageHtml = ({ where, stops, place, tall = false, loader = '' }) => trailHtml(stops, place, where) + boxHtml(tall, loader);
