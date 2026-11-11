const ASPIN_SECONDS = 4.1;
const PUSPIN_SECONDS = 5.4;

const ASPIN_TRACKS = {
  gaze: [
    [0, 0],
    [0.16, 0],
    [0.37, -23],
    [0.95, -23],
    [1.28, 7],
    [1.62, 0],
    [4.1, 0],
  ],
  head: [
    [0, 0],
    [0.3, 0],
    [0.57, 1],
    [0.92, 0.87],
    [1.29, -0.21],
    [1.65, 0],
    [4.1, 0],
  ],
  leftEar: [
    [0, 0],
    [0.28, 0],
    [0.5, 12],
    [0.8, 8],
    [1.16, -4],
    [1.38, 3],
    [1.63, 0],
    [4.1, 0],
  ],
  rightEar: [
    [0, 0],
    [0.36, 0],
    [0.59, -17],
    [0.88, -10],
    [1.26, 5],
    [1.48, -3],
    [1.7, 0],
    [4.1, 0],
  ],
  tail: [
    [0, 0],
    [0.48, 0],
    [0.7, 6],
    [0.9, -10],
    [1.09, 6],
    [1.27, -8],
    [1.44, 5],
    [1.65, -4],
    [1.9, 0],
    [4.1, 0],
  ],
  blink: [
    [0, 1],
    [1.73, 1],
    [1.81, 0.018],
    [1.96, 1],
    [2.07, 1],
    [2.15, 0.018],
    [2.31, 1],
    [4.1, 1],
  ],
};

const PUSPIN_TRACKS = {
  gaze: [
    [0, 0],
    [0.34, 0],
    [0.67, 19],
    [1.4, 19],
    [2.28, 13],
    [2.96, 0],
    [5.4, 0],
  ],
  head: [
    [0, 0],
    [0.6, 0],
    [1.17, 1],
    [2.01, 0.83],
    [2.88, 0],
    [5.4, 0],
  ],
  blink: [
    [0, 1],
    [1.12, 1],
    [1.44, 0.7],
    [1.82, 0.018],
    [2.06, 0.018],
    [2.59, 0.88],
    [2.88, 1],
    [5.4, 1],
  ],
  tail: [
    [0, 0],
    [2.13, 0],
    [2.34, -56],
    [2.49, 17],
    [2.68, -9],
    [2.91, 0],
    [3.66, 0],
    [3.83, -19],
    [4.02, 6],
    [4.28, 0],
    [5.4, 0],
  ],
  ear: [
    [0, 0],
    [2.22, 0],
    [2.37, 9],
    [2.57, -3],
    [2.77, 0],
    [5.4, 0],
  ],
};

function valueAt(track, time) {
  const end = track.findIndex(([at]) => at >= time);
  if (end <= 0) return end === 0 ? track[0][1] : track.at(-1)[1];
  const [from, start] = track[end - 1];
  const [to, finish] = track[end];
  const ratio = (time - from) / (to - from);
  const smooth = ratio * ratio * (3 - 2 * ratio);
  return start + (finish - start) * smooth;
}

function pathCoordinates(element) {
  const source = element.getAttribute("d");
  const pairs = source.match(/-?\d+(?:\.\d+)?/g).map(Number);
  return (mapPoint) => {
    let cursor = 0;
    let point;
    element.setAttribute(
      "d",
      source.replace(/-?\d+(?:\.\d+)?/g, () => {
        if (cursor % 2 === 0)
          point = mapPoint(pairs[cursor], pairs[cursor + 1]);
        return Number(point[cursor++ % 2].toFixed(3));
      }),
    );
  };
}

function part(svg, name) {
  const layer = [...svg.querySelectorAll("[id]")].find(
    ({ id }) => id === name || id.endsWith(`-${name}`),
  );
  if (!layer) throw new Error(`Missing avatar contour ${name}`);
  return layer;
}

function aroundPivot(layer) {
  const [px, py] = layer.dataset.pivot.split(" ").map(Number);
  return ({ x = 0, y = 0, rotate = 0, sx = 1, sy = 1 }) => {
    layer.setAttribute(
      "transform",
      `translate(${x} ${y}) rotate(${rotate} ${px} ${py}) translate(${px} ${py}) scale(${sx} ${sy}) translate(${-px} ${-py})`,
    );
  };
}

function rigEye(svg, side, lidDepth) {
  const aperture = part(svg, `${side}-eye-aperture`);
  const clip = part(svg, `${side}-eye-aperture-clip`).querySelector("path");
  const rim = part(svg, `${side}-eye-upper-rim`);
  const { x, y, width, height } = aperture.getBBox();
  const lidCenter = y + height * 0.56;
  const eyeCenter = x + width / 2;
  const eyelid = [aperture, clip, rim].map(pathCoordinates);
  const pupils = [
    ...part(svg, `${side}-eye-pupils`).querySelectorAll("path"),
  ].map(pathCoordinates);
  return (opening, glance, glanceY) => {
    for (const path of eyelid) {
      path((x, y) => {
        const across = (x - eyeCenter) / (width / 2);
        const curve = Math.max(0, 1 - across ** 2);
        const closedLid = lidDepth * (1 - opening) * curve;
        return [x, lidCenter + (y - lidCenter) * opening + closedLid];
      });
    }
    for (const path of pupils) path((x, y) => [x + glance, y + glanceY]);
  };
}

function rigTailTip(svg) {
  const tail = svg.querySelector('[data-role="tail"]');
  const silhouette = part(svg, "hooked-tail-silhouette-clip").querySelector(
    "path",
  );
  const contours = [silhouette, ...tail.querySelectorAll("path")].map(
    pathCoordinates,
  );
  return (flick) => {
    for (const path of contours) {
      // Ease the displacement into the upper tail. The base stays planted
      // and the bands and tip paint bend with the same contour.
      path((x, y) => {
        const weight = Math.max(0, Math.min(1, (1030 - y) / 212));
        return [
          x + flick * weight ** 2,
          y + Math.abs(flick) * 0.16 * weight ** 2,
        ];
      });
    }
  };
}

/**
 * Sample the motion directly on the named vector layers. The returned
 * controller has no timer so each preview can play, pause or scrub it.
 */
export function createAvatarMotion(svg, species) {
  const dog = species === "dog";
  const duration = dog ? ASPIN_SECONDS : PUSPIN_SECONDS;
  const tracks = dog ? ASPIN_TRACKS : PUSPIN_TRACKS;
  const pose = (role) =>
    aroundPivot(svg.querySelector(`[data-role="${role}"]`));
  const head = pose("head");
  const body = pose("body");
  const leftEar = pose("leftEar");
  const rightEar = pose("rightEar");
  const tail = dog ? pose("tail") : rigTailTip(svg);
  const perkBrow = dog ? part(svg, "right-eyebrow") : null;
  const leftEye = rigEye(svg, "left", dog ? 8 : 16);
  const rightEye = rigEye(svg, "right", dog ? 8 : 16);

  function seek(seconds) {
    const time = Math.max(0, Math.min(duration, seconds));
    const get = (name) => valueAt(tracks[name], time);
    const breath = Math.sin((Math.PI * time) / duration) ** 2;
    const turn = get("head");
    const gaze = get("gaze");
    const blink = get("blink");
    leftEye(blink, gaze, dog ? -4 * turn : 3 * turn);
    rightEye(blink, gaze, dog ? -4 * turn : 3 * turn);
    if (dog) {
      perkBrow.setAttribute("transform", `translate(0 ${-13 * turn})`);
      body({ rotate: -1.9 * turn, sy: 1 + 0.019 * turn + 0.009 * breath });
      head({ x: -23 * turn, y: -14 * turn - 5 * breath, rotate: -5 * turn });
      leftEar({ rotate: get("leftEar") });
      rightEar({ rotate: get("rightEar") });
      tail({ rotate: get("tail") });
    } else {
      body({ sy: 1 + 0.013 * breath - 0.012 * (1 - blink) });
      head({
        x: 10 * turn,
        y: 12 * (1 - blink) - 3 * breath,
        rotate: 3.6 * turn,
      });
      leftEar({ rotate: 0 });
      rightEar({ rotate: get("ear") });
      tail(get("tail"));
    }
  }

  return { duration, seek };
}
