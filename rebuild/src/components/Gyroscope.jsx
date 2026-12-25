import { useEffect, useRef } from 'react';
import { Euler, IcosahedronGeometry, Matrix4, Vector3 } from 'three';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The tracks are thin bands, with their broad faces parallel to the spin axis.
// Generate each rim from a circle and sample its arc during the camera push.
const vertex = `#version 300 es
  uniform mat4 pose;
  uniform vec4 lens;
  uniform highp int object;
  uniform float shutter, flare, time;
  in vec3 point;
  out vec3 local;
  out vec3 world;
  void main() {
    local = point;
    if (flare > 0.) {
      float sweep = sin(time*1.3)*.045;
      float angle = object == 1
        ? (gl_VertexID == 0 ? 0. : 3.14159) + sweep
        : (gl_VertexID == 0 ? 1.31 : gl_VertexID == 1 ? -1.88 : -1.03) - sweep;
      local = vec3(cos(angle),sin(angle),0.);
      gl_PointSize = flare;
    } else if (object != 0) {
      float a = (float(gl_InstanceID) / 10. - .5) * shutter;
      local.yz = mat2(cos(a), sin(a), -sin(a), cos(a))*local.yz;
    }
    world = mat3(pose) * local;
    gl_Position = vec4(lens.xy + world.xy * lens.zw, -.3*world.z, 1.);
    if (flare == 0.) local = point;
  }`;

const fragment = `#version 300 es
  precision highp float;
  uniform float time, fracture, alpha, flare;
  uniform highp int object;
  in vec3 local, world;
  out vec4 color;

  float grain(vec2 p){
    vec3 q = fract(p.xyx*vec3(.1031,.103,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }

  vec3 stone(){
    vec3 normal = normalize(cross(dFdx(world),dFdy(world)));
    vec3 light = normalize(vec3(-.85,1.,.22));
    float diffuse = max(0.,dot(normal,light));
    float reflection = max(0.,dot(reflect(-light,normal),vec3(0.,0.,1.)));
    vec3 rock = vec3(.11,.13,.18) + vec3(.14,.16,.2)*diffuse
                + .24*pow(reflection,7.);
    float strata = sin(local.y*143.+local.z*88.+4.*sin(local.x*51.));
    rock *= .88 + .2*grain(floor(local.xy*230.)) + .09*strata;
    float x = world.x;
    float edge = abs(world.y-.72*x+.006*sin(x*83.)+.003*sin(x*194.));
    float split = exp(-edge*45.) + .6*(1.-smoothstep(.003,.012,edge));
    return rock + vec3(1.,.72,.33)*fracture*split;
  }

  vec3 metal(){
    float sweep = sin(time*1.3)*.045;
    float rough = grain(floor(vec2(local.x+local.y,local.z)*800.));
    float edge = smoothstep(.03,.038,abs(local.z));
    float texture = .86 + .24*rough + .13*grain(floor(local.xy*143.));
    if (object == 1) {
      float glint = exp(-abs(local.y-sweep*local.x)*9.);
      vec3 gold = mix(vec3(.18,.13,.1),vec3(.5,.33,.22),.5+.5*local.y);
      return texture * gold + vec3(1.,.74,.38)*glint*1.2
        + vec3(.67,.62,.49)*edge;
    }
    float shine = exp(-abs(local.x - .26 - sweep)*8.);
    vec3 silver = vec3(.17,.21,.3) + .055*edge;
    if (object == 2) {
      if (local.y > 0.) silver += vec3(.82,.9,1.)*shine;
      else {
        silver += vec3(.82,.9,1.)*exp(-abs(local.x+.31+sweep)*12.);
        silver += vec3(1.,.68,.35)*exp(-abs(local.x-.51+sweep)*13.);
      }
    } else {
      silver += vec3(.55,.63,.75)*exp(-abs(local.x-.46+sweep)*6.)*max(0.,local.y);
    }
    return texture * silver;
  }
  void main() {
    if (flare > 0.) {
      float d = length(gl_PointCoord-.5);
      vec3 tint = object == 1 || local.x > .4 ? vec3(1.,.7,.35) : vec3(.56,.77,1.);
      color = vec4(tint+exp(-25.*d),alpha*exp(-8.*d)*(1.-smoothstep(.32,.5,d)));
    } else {
      float softness = smoothstep(.04,.7,1.-alpha)*pow(abs(local.z/.039),2.);
      color = vec4(object == 0 ? stone() : metal(), alpha*(1.-softness));
    }
  }`;

function geometry() {
  const shape = new IcosahedronGeometry(1, 17);
  const positions = shape.getAttribute('position');
  const v = new Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.fromBufferAttribute(positions, i);
    const { x, y, z } = v;
    const ridge = Math.abs(Math.sin(7 * x + 2 * Math.sin(4 * y + z) + z));
    const grit = Math.sin(326 * x + 603 * y - 515 * z);
    const fault = Math.sin(16 * x - 7 * z + 2 * Math.sin(6 * y));
    v.multiplyScalar(0.26 - 0.022 * ridge + 0.004 * grit + 0.005 * fault);
    positions.setXYZ(i, v.x, v.y, v.z);
  }
  const points = [...positions.array];
  for (let i = 0; i <= 192; i++) {
    const a = (i * Math.PI) / 96;
    for (const z of [-0.039, 0.039]) points.push(Math.cos(a), Math.sin(a), z);
  }
  return { vertices: new Float32Array(points), count: positions.count };
}

const tracks = [
  // Radius, incline, bank and relative spin.
  [1.16, -1.315, 0.36, 0.77],
  [1, 0.886, 1.525, 1],
  [0.945, -1.28, -0.58, -1.25],
];

function camera(canvas, p, t) {
  const { width: w, height: h } = canvas;
  const mobile = w < h;
  const zoom = smooth(0.54, 1.06, p);
  const radius =
    (mobile ? Math.min(0.15 * h, 0.36 * w) : Math.min(0.315 * h, 0.225 * w)) *
    (1 + 1.26 * zoom);
  return {
    radius,
    x: mobile ? 0 : 0.4 - 0.31 * zoom,
    y: mobile ? 0.52 * (1 - zoom) : 0,
    spin: 13 * zoom + 0.036 * Math.sin(t * 0.82) + p * 0.07,
  };
}

// Keep the camera path on browsers without WebGL, using projected ellipses.
function flatScene(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  return {
    draw(p, t) {
      const { radius, x, y, spin } = camera(canvas, p, t);
      const { width, height } = canvas;
      ctx.resetTransform();
      ctx.clearRect(0, 0, width, height);
      ctx.translate(((1 + x) * width) / 2, ((1 - y) * height) / 2);
      ctx.scale(radius, radius);
      ctx.fillStyle = '#1d2333';
      ctx.beginPath();
      ctx.arc(0, 0, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 0.049;
      tracks.forEach(([size, incline, bank, rate], i) => {
        const paint = ctx.createLinearGradient(-size, 0, size, 0);
        paint.addColorStop(0, '#fff5d8');
        paint.addColorStop(0.42, i ? '#27354c' : '#865620');
        paint.addColorStop(1, i ? '#bdcff4' : '#f2c581');
        ctx.strokeStyle = paint;
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          size,
          size * Math.abs(Math.cos(incline + spin * rate)),
          -bank,
          0,
          2 * Math.PI,
        );
        ctx.stroke();
      });
    },
    dispose() {},
  };
}

function createScene(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!gl) return flatScene(canvas);
  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const { vertices, count } = geometry();
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 0, 0);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const pose = uniform('pose'),
    lens = uniform('lens'),
    clock = uniform('time'),
    fracture = uniform('fracture'),
    object = uniform('object'),
    alpha = uniform('alpha'),
    flare = uniform('flare'),
    shutter = uniform('shutter');
  gl.enable(gl.DEPTH_TEST);
  const matrix = new Matrix4(),
    poses = tracks.map(() => new Matrix4()),
    rotation = new Euler(0, 0, 0, 'ZXY'),
    scale = new Vector3();

  return {
    draw(p, t) {
      const { width: w, height: h } = canvas;
      const { radius, x, y, spin } = camera(canvas, p, t);
      const speed = smooth(0.53, 0.76, p);
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(lens, x, y, (2 * radius) / w, (2 * radius) / h);
      gl.uniform1f(clock, t);
      gl.uniform1f(fracture, smooth(0.68, 0.83, p));
      gl.uniform1f(alpha, 1);
      gl.uniform1i(object, 0);
      matrix.makeRotationY(0.11 * t + p * 0.6);
      gl.uniformMatrix4fv(pose, false, matrix.elements);
      gl.drawArrays(gl.TRIANGLES, 0, count);

      const samples = speed > 0.001 ? 11 : 1;
      if (samples > 1) {
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(
          gl.SRC_ALPHA,
          gl.ONE_MINUS_SRC_ALPHA,
          gl.ONE,
          gl.ONE_MINUS_SRC_ALPHA,
        );
        gl.depthMask(false);
      }
      tracks.forEach(([size, incline, bank, rate], i) => {
        rotation.set(
          incline + spin * rate,
          0.055 * Math.sin(t + i),
          bank + 0.024 * Math.sin(t * 0.61 + i),
        );
        poses[i].makeRotationFromEuler(rotation).scale(scale.setScalar(size));
        gl.uniformMatrix4fv(pose, false, poses[i].elements);
        gl.uniform1i(object, i + 1);
        gl.uniform1f(shutter, (i === 0 ? 0.09 : 0.42) * speed);
        gl.uniform1f(alpha, 1 / (1 + speed * (i === 0 ? 3 : 4)));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, count, 386, samples);
      });
      if (speed < 1) {
        gl.enable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.blendFuncSeparate(
          gl.SRC_ALPHA,
          gl.ONE,
          gl.ONE,
          gl.ONE_MINUS_SRC_ALPHA,
        );
        const pulse =
          Math.exp(-((p - 0.22) ** 2) / 0.003) *
          (0.5 + 0.5 * Math.sin(t * 2.6));
        for (let i = 0; i < 2; i++) {
          gl.uniformMatrix4fv(pose, false, poses[i].elements);
          gl.uniform1i(object, i + 1);
          gl.uniform1f(alpha, (1 - speed) * (i ? 0.68 + pulse * 0.32 : 1));
          gl.uniform1f(flare, radius * (i ? 0.28 + 0.33 * pulse : 0.4));
          gl.drawArrays(gl.POINTS, 0, i + 2);
        }
        gl.uniform1f(flare, 0);
        gl.enable(gl.DEPTH_TEST);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export default function Gyroscope({ paused, progress }) {
  const canvas = useRef(null);
  const scene = useRef(null);
  const elapsed = useRef(0);
  useEffect(
    () => () => {
      scene.current?.dispose();
      scene.current = null;
    },
    [],
  );
  useEffect(() => {
    const el = canvas.current;
    let visible = false,
      frame,
      last;
    function draw(now) {
      if (!scene.current) return;
      const dt = Math.min(50, now - (last ?? now));
      last = now;
      if (!paused) elapsed.current += dt / 1000;
      scene.current.draw(progress.current, elapsed.current);
      if (!paused && visible) frame = requestAnimationFrame(draw);
    }
    function update() {
      cancelAnimationFrame(frame);
      last = undefined;
      if (visible && !document.hidden) {
        scene.current ??= createScene(el);
        frame = requestAnimationFrame(draw);
      }
    }
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const dpr = Math.min(window.devicePixelRatio, 1.6, 1650 / width);
      const w = Math.max(1, Math.round(width * dpr));
      const h = Math.max(1, Math.round(height * dpr));
      if (el.width !== w) el.width = w;
      if (el.height !== h) el.height = h;
      update();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    resize.observe(el);
    observer.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      cancelAnimationFrame(frame);
    };
  }, [paused, progress]);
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
