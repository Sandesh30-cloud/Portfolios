// Each pair has two displacement fields, measured on a 560 x 322 analysis grid.
// RG points from the first frame to the second. BA tracks the reverse trip.
export async function loadFlow(name, signal) {
  const response = await fetch('/motion/' + name + '.flow', {
    signal,
    priority: 'low',
  });
  if (!response.ok) throw Error(response.statusText);
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const data = await new Response(stream).arrayBuffer();
  const [width, height, count] = new Uint16Array(data, 0, 3);
  const stride = width * height * 4;
  if (data.byteLength !== 6 + 2 * count + stride * count)
    throw Error('Invalid motion field');
  const units = new Uint16Array(data, 6, count);
  const samples = new Uint8Array(data, 6 + 2 * count);
  return { width, height, count, units, samples, stride };
}

const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const fragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 color;
uniform sampler2D firstFrame, secondFrame, vectors;
uniform float fraction, unit;

vec4 motion(vec2 at) {
  return (texture(vectors,at)*255.-128.)*unit/vec4(560.,322.,560.,322.);
}
void main(){
  float t=fraction;
  if(t<=0.){
    color=texture(firstFrame,uv);
    return;
  }
  vec2 a=uv,b=uv;
  if(unit>0.){
    // Backtrack from the intermediate pose to both visible surfaces. Refine
    // at the displaced coordinates so the moving coat stays aligned.
    vec4 v=motion(uv);
    a=uv-t*v.xy;
    b=uv-(1.-t)*v.zw;
    vec2 f=motion(a).xy;
    vec2 r=motion(b).zw;
    a=uv-t*f;
    b=uv-(1.-t)*r;
    // Where the two estimates disagree (revealed background, moving edges)
    // favour the nearer pose rather than leaving a second silhouette.
    vec2 error=(f+r)*vec2(560.,322.);
    float mismatch=smoothstep(.6,4.,length(error));
    t=mix(t,smoothstep(.16,.84,t),mismatch);
  }
  color=mix(texture(firstFrame,a),texture(secondFrame,b),t);
}`;

function gpuRenderer(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const unit = uniform('unit'),
    fraction = uniform('fraction');
  const first = uniform('firstFrame'),
    second = uniform('secondFrame');
  const textures = [0, 1, 2].map((i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    return texture;
  });
  gl.uniform1i(uniform('vectors'), 2);
  // Warm up the pipeline on the hidden canvas, before the first scroll.
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  // Reuse the texture shared by consecutive pairs in either direction.
  const resident = [null, null];
  let lastFlow, lastIndex;
  function upload(slot, bitmap) {
    if (resident[slot] === bitmap) return;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
    resident[slot] = bitmap;
  }
  return {
    draw(a, b, t, flow, index) {
      const slot = resident[1] === a || resident[0] === b ? 1 : 0;
      upload(slot, a);
      if (b) upload(1 - slot, b);
      gl.uniform1i(first, slot);
      gl.uniform1i(second, 1 - slot);
      const scale = flow?.units[index] || 0;
      if (scale && (flow !== lastFlow || lastIndex !== index)) {
        gl.activeTexture(gl.TEXTURE2);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          flow.width,
          flow.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          flow.samples,
          index * flow.stride,
        );
        lastFlow = flow;
        lastIndex = index;
      }
      gl.uniform1f(unit, scale / 256);
      gl.uniform1f(fraction, t);
      gl.viewport(0, 0, a.width, a.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteProgram(program);
    },
  };
}

export function createRenderer(canvas, refresh) {
  const gl =
    window.DecompressionStream &&
    canvas.getContext('webgl2', {
      antialias: false,
      depth: false,
      stencil: false,
      alpha: false,
      powerPreference: 'low-power',
    });
  if (!gl) {
    const ctx = canvas.getContext('2d', { alpha: false });
    return {
      draw(a, b, t) {
        ctx.drawImage(a, 0, 0);
        if (t > 0) {
          ctx.globalAlpha = t;
          ctx.drawImage(b, 0, 0);
          ctx.globalAlpha = 1;
        }
      },
      destroy() {},
    };
  }
  let renderer = gpuRenderer(gl);
  function lost(event) {
    event.preventDefault();
  }
  function reset() {
    renderer = gpuRenderer(gl);
    refresh();
  }
  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', reset);
  return {
    interpolate: true,
    draw(...args) {
      renderer.draw(...args);
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', reset);
      renderer.destroy();
    },
  };
}
