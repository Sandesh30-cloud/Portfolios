import { useEffect, useRef } from 'react';
import { CatmullRomCurve3, Matrix4, Quaternion, Vector3 } from 'three';

const STEPS = 320;
const FOCUS = 120;
const SIZE = 1024;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// A cell of film with perforations baked into the emulsion. The tile's left
// and right edges meet, so the distant cells can use mipmaps without seams.
function exposure(image) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = SIZE;
  const pen = tile.getContext('2d');
  pen.scale(SIZE / 512, SIZE / 512);
  pen.fillStyle = '#09080e';
  pen.fillRect(0, 0, 512, 512);
  pen.save();
  pen.beginPath();
  pen.roundRect(10, 115, 492, 282, 12);
  pen.clip();
  if (image.naturalWidth) pen.drawImage(image, 10, 115, 492, 282);
  pen.fillStyle = '#20346734';
  pen.fillRect(10, 115, 492, 282);
  pen.translate(303, 220);
  const glass = pen.createLinearGradient(-47, 0, 47, 0);
  glass.addColorStop(0, '#95b6fa');
  glass.addColorStop(0.42, '#3b4365');
  glass.addColorStop(0.5, '#fcdbb2');
  glass.addColorStop(0.55, '#241a46');
  glass.addColorStop(1, '#9391e1');
  pen.fillStyle = glass;
  pen.beginPath();
  pen.moveTo(0, -74);
  pen.lineTo(47, 0);
  pen.lineTo(0, 74);
  pen.lineTo(-47, 0);
  pen.closePath();
  pen.fill();
  pen.strokeStyle = '#b8c4f3';
  pen.stroke();
  const glow = pen.createRadialGradient(0, 0, 0, 0, 0, 58);
  glow.addColorStop(0, 'white');
  glow.addColorStop(0.12, '#ffe6b9');
  glow.addColorStop(0.5, '#ffad6788');
  glow.addColorStop(1, '#ffab6700');
  pen.fillStyle = glow;
  pen.fillRect(-58, -58, 116, 116);
  pen.restore();
  for (const y of [54, 458]) {
    for (let x = 64; x < 512; x += 128) {
      const gold = pen.createLinearGradient(x - 42, y, x + 42, y);
      gold.addColorStop(0, '#de8441');
      gold.addColorStop(0.18, '#ffc984');
      gold.addColorStop(0.54, '#ffe0a4');
      gold.addColorStop(0.9, '#ffbc6f');
      gold.addColorStop(1, '#b76130');
      pen.fillStyle = gold;
      pen.shadowColor = '#ffac51';
      pen.shadowBlur = 25;
      pen.beginPath();
      pen.roundRect(x - 42, y - 30, 84, 60, 8);
      pen.fill();
      pen.shadowBlur = 0;
    }
  }
  pen.fillStyle = '#dcc2a246';
  for (const y of [2, 111, 400, 509]) pen.fillRect(0, y, 512, 1);
  return tile;
}

// Control points specify where each rail crosses the frame at the middle of
// the shot. Lift them to world space so rolling the tape changes perspective.
function track(aspect) {
  const controls = [
    [-0.01, 0.77, 0.02, 0.78],
    [0.086, 0.732, 0.11, 0.782],
    [0.18, 0.61, 0.23, 0.794],
    [0.286, 0.505, 0.352, 0.814],
    [0.395, 0.521, 0.453, 0.729],
    [0.497, 0.474, 0.54, 0.635],
    [0.605, 0.423, 0.64, 0.55],
    [0.694, 0.397, 0.726, 0.452],
    [0.762, 0.355, 0.79, 0.364],
    [0.822, 0.306, 0.822, 0.306],
  ];
  function rail(k) {
    return new CatmullRomCurve3(
      controls.map((row, i) => {
        const depth = 1 + 0.02 * (i - 3) ** 2;
        return new Vector3(
          (row[k] - 0.5) * aspect * depth,
          (0.5 - row[k + 1]) * depth,
          -depth,
        );
      }),
      false,
      'catmullrom',
    );
  }
  const top = rail(0),
    bottom = rail(2);
  const cellCount = 5.7 * Math.max(0.44, Math.min(1.3, aspect / 1.63));
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const s = i / STEPS;
    const a = top.getPoint(s),
      b = bottom.getPoint(s);
    const span = a.clone().sub(b).multiplyScalar(0.5);
    span.y *= 0.7 + 0.3 * smooth(0.4, 1.25, aspect);
    const tangent = top.getTangent(s).add(bottom.getTangent(s)).normalize();
    return {
      s,
      center: a.lerp(b, 0.5),
      span,
      tangent,
      film: -cellCount * Math.log(1 - 0.945 * s),
      p: new Vector3(),
      q: new Vector3(),
      axis: new Vector3(),
      edge: new Vector3(),
    };
  });
}

// Travel along the strip, then aim the camera perpendicular to the particular
// cell we are entering. Tying this to scroll distance permits reverse playback.
function project(path, data, aspect, progress, time) {
  const start = smooth(0, 0.47, progress);
  const zoom = smooth(0.56, 0.96, progress);
  const drift = (1 - zoom) * 0.028 * Math.sin(time * 1.4);
  for (const { s, center, span, tangent, axis, edge, p, q } of path) {
    const wave = Math.sin(11 * s + time * 0.83 + progress * 7);
    const bend = Math.sin(Math.PI * s);
    axis.copy(center);
    axis.x += (1 - start) * (0.07 - s * 0.43) * aspect;
    axis.y -= (1 - start) * (0.29 + s * 0.6) * -axis.z;
    axis.y += bend * (0.011 * wave + 0.24 * (0.5 - progress) * (1 - zoom));
    edge
      .copy(span)
      .applyAxisAngle(
        tangent,
        0.22 * wave * (1 - zoom) +
          1.52 * (1 - start) * Math.cos(s * 6 + progress * 6) +
          0.48 * Math.sin(Math.PI * zoom),
      );
    edge.multiplyScalar(0.3 + 0.7 * start);
    p.copy(axis).add(edge);
    q.copy(axis).sub(edge);
  }
  const focus = path[FOCUS];
  const side = path[FOCUS + 1].axis
    .clone()
    .sub(path[FOCUS - 1].axis)
    .normalize();
  const normal = side.clone().cross(focus.edge).normalize();
  const up = normal.clone().cross(side).normalize();
  const target = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(side, up, normal),
  );
  const view = new Quaternion().slerp(target, zoom);
  const aim = focus.axis.clone().divideScalar(-focus.axis.z);
  aim.x *= 1 - zoom;
  aim.y *= 1 - zoom;
  const distance = -focus.axis.z * Math.pow(0.085, zoom);
  const eye = focus.axis
    .clone()
    .addScaledVector(aim.applyQuaternion(view), -distance);
  view.invert();
  let offset = 0;
  // Decelerate the sprockets without reversing as the camera locks.
  const remaining =
    progress < 0.55 ? 0.7 - progress : Math.max(0, 0.85 - progress) ** 2 / 0.6;
  const travel = 0.5 - focus.film - 5 * remaining + drift;
  // Pull the film taut as it approaches the lens so the last exposure
  // reads as a flat, undistorted image in the foreground.
  const tension = smooth(0.32, 0.94, zoom);
  const flat = new Vector3();
  for (const { p, q, s, film } of path) {
    const light =
      (0.68 + 0.29 * Math.sin(s * 16 - progress * 3 + time * 0.6) ** 4) *
        (1 - zoom) +
      zoom;
    for (const v of [p, q]) {
      if (tension > 0) {
        flat
          .copy(focus.axis)
          .addScaledVector(side, (film - focus.film) * 0.26)
          .addScaledVector(up, v === p ? 0.13 : -0.13);
        v.lerp(flat, tension);
      }
      v.sub(eye).applyQuaternion(view);
      data[offset++] = (v.x * 2) / aspect;
      data[offset++] = v.y * 2;
      data[offset++] = -v.z;
      data[offset++] = film + travel;
      data[offset++] = v === p ? 0 : 1;
      data[offset++] = light;
    }
  }
}

function renderGL(gl, data) {
  const program = gl.createProgram();
  function shader(type, source) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }
  shader(
    gl.VERTEX_SHADER,
    `
    attribute vec3 point;
    attribute vec3 exposure;
    varying mediump vec3 uv;
    void main(){
      gl_Position=vec4(point.xy,point.z-0.01,point.z);
      uv=exposure;
    }`,
  );
  shader(
    gl.FRAGMENT_SHADER,
    `
    precision mediump float;
    varying mediump vec3 uv;
    uniform sampler2D film;
    void main(){
      vec3 color=texture2D(film,uv.xy).rgb;
      float gloss=0.075*pow(uv.z,5.0);
      gl_FragColor=vec4(color*uv.z+gloss*vec3(.76,.85,1.),1.);
    }`,
  );
  gl.linkProgram(program);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  for (const [name, offset] of [
    ['point', 0],
    ['exposure', 12],
  ]) {
    const loc = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 24, offset);
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  return {
    update(tile) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tile);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    draw() {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length / 6);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

// On devices with hardware acceleration disabled, approximate perspective
// with narrow, overlapping strips cut from the same repeating exposure.
function render2D(ctx, data) {
  let tile;
  return {
    update(image) {
      tile = image;
    },
    draw() {
      const { width, height } = ctx.canvas;
      ctx.resetTransform();
      ctx.clearRect(0, 0, width, height);
      const x = (i) => ((1 + data[i] / data[i + 2]) * width) / 2;
      const y = (i) => ((1 - data[i + 1] / data[i + 2]) * height) / 2;
      for (let i = data.length - 24; i >= 0; i -= 12) {
        if (data[i + 2] < 0.01 || data[i + 8] < 0.01 || data[i + 14] < 0.01)
          continue;
        const source = (data[i + 3] - Math.floor(data[i + 3])) * SIZE;
        const sw = Math.min(SIZE - source, (data[i + 15] - data[i + 3]) * SIZE);
        if (sw <= 0) continue;
        const ax = x(i),
          ay = y(i),
          bx = x(i + 6),
          by = y(i + 6);
        if (
          (ax < -width * 0.3 && bx < -width * 0.3) ||
          (ax > width * 1.3 && bx > width * 1.3)
        )
          continue;
        const dx = x(i + 12) - ax,
          dy = y(i + 12) - ay;
        const bendX = x(i + 18) - bx - dx,
          bendY = y(i + 18) - by - dy;
        const rows = Math.min(9, Math.ceil(Math.hypot(bendX, bendY)) + 1);
        const spanX = (bx - ax) / rows,
          spanY = (by - ay) / rows;
        for (let row = 0; row < rows; row++) {
          const across = (row + 0.5) / rows;
          ctx.setTransform(
            (dx + across * bendX) * 1.07,
            (dy + across * bendY) * 1.07,
            spanX * 1.005,
            spanY * 1.005,
            ax + spanX * row,
            ay + spanY * row,
          );
          ctx.drawImage(
            tile,
            source,
            (row * SIZE) / rows,
            sw,
            SIZE / rows,
            0,
            0,
            1,
            1,
          );
        }
      }
    },
    dispose() {},
  };
}

export default function Filmstrip({ paused, progress }) {
  const canvas = useRef(null);
  const still = useRef(paused);
  still.current = paused;
  useEffect(() => {
    const el = canvas.current;
    const data = new Float32Array((STEPS + 1) * 12);
    const gl = el.getContext('webgl', { alpha: true, antialias: true });
    const renderer = gl
      ? renderGL(gl, data)
      : render2D(el.getContext('2d'), data);
    const image = new Image();
    let path,
      aspect,
      frame,
      previous,
      dirty = true,
      elapsed = 0,
      last;
    renderer.update(exposure(image));
    image.onload = () => {
      renderer.update(exposure(image));
      dirty = true;
    };
    image.src = '/dunes.webp';
    const resize = new ResizeObserver(() => {
      const scale = Math.min(devicePixelRatio, 1.75);
      el.width = Math.max(1, Math.round(el.clientWidth * scale));
      el.height = Math.max(1, Math.round(el.clientHeight * scale));
      aspect = el.width / el.height;
      path = track(aspect);
      dirty = true;
    });
    resize.observe(el);
    function animate(now) {
      frame = requestAnimationFrame(animate);
      const t = clamp(progress.current);
      const dt = Math.min(50, now - (last ?? now)) / 1000;
      last = now;
      const idle = t === 1 || t === 0;
      if (!dirty && previous === t && (idle || still.current)) return;
      previous = t;
      el.style.visibility = t === 0 ? 'hidden' : 'visible';
      if (!path || t === 0) {
        dirty = false;
        return;
      }
      if (!still.current) elapsed += dt;
      project(path, data, aspect, t, elapsed);
      renderer.draw();
      el.style.filter =
        t > 0.91 ? 'brightness(' + (1 - smooth(0.91, 0.995, t)) + ')' : 'none';
      dirty = false;
    }
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      image.onload = null;
      renderer.dispose();
    };
  }, [progress]);
  return (
    <canvas
      aria-hidden="true"
      ref={canvas}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
