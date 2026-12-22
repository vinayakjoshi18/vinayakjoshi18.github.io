// Draws the dots: up to 33,000 of them, 60 times a second. The graphics chip does the work, so phones stay fast.
// If a browser can't do that, the same dots are drawn the ordinary way.
window.DOTS = (() => {
  'use strict';
  const MOST = 40000;
  let canvas = document.getElementById('dots');
  let sharpest = 2; // screen pixels per dot pixel, at most
  let measures = null;

  function withChip(gl) {
    const memory = new ArrayBuffer(MOST * 16), place = new Float32Array(memory), tint = new Uint32Array(memory);
    let count = 0, colour = 0;
    const part = (type, code) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    // A dot smaller than a pixel can't be drawn smaller, so it is drawn paler instead ("share").
    gl.attachShader(program, part(gl.VERTEX_SHADER, `
      attribute vec3 dot;
      attribute vec4 colour;
      uniform vec3 screen;
      varying vec4 paint;
      varying float radius;
      void main() {
        radius = dot.z * screen.z;
        gl_Position = vec4(dot.x * screen.x - 1.0, 1.0 - dot.y * screen.y, 0.0, 1.0);
        gl_PointSize = 2.0 * radius + 2.0;
        float edge = radius + 0.5;
        float share = radius < 0.5 ? 3.0 * radius * radius / (edge * edge * edge) : radius * radius / (radius * radius + 0.083);
        paint = vec4(colour.rgb * colour.a, colour.a) * share;
      }`));
    gl.attachShader(program, part(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec4 paint;
      varying float radius;
      void main() {
        float far = length(gl_PointCoord - 0.5) * (2.0 * radius + 2.0);
        gl_FragColor = paint * clamp(radius + 0.5 - far, 0.0, 1.0);
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    const dotAt = gl.getAttribLocation(program, 'dot'), colourAt = gl.getAttribLocation(program, 'colour');
    const screen = gl.getUniformLocation(program, 'screen');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, memory.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(dotAt);
    gl.enableVertexAttribArray(colourAt);
    gl.vertexAttribPointer(dotAt, 3, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(colourAt, 4, gl.UNSIGNED_BYTE, true, 16, 12);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      size(w, h, sharp) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform3f(screen, 2 / w, 2 / h, sharp);
      },
      begin() {
        count = 0;
      },
      colour(hex, alpha) {
        const v = parseInt(hex.slice(1), 16);
        colour = ((Math.round(alpha * 255) << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
      },
      dot(x, y, r) {
        if (count === MOST) return;
        const i = count++ * 4;
        place[i] = x;
        place[i + 1] = y;
        place[i + 2] = r;
        tint[i + 3] = colour;
      },
      end() {
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (!count) return;
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, place.subarray(0, count * 4));
        gl.drawArrays(gl.POINTS, 0, count);
      }
    };
  }

  function withoutChip(q) {
    const finish = () => q.fill();
    return {
      size(w, h, sharp) {
        q.setTransform(sharp, 0, 0, sharp, 0, 0);
      },
      begin() {
        q.clearRect(0, 0, canvas.width, canvas.height);
        q.beginPath();
      },
      colour(hex, alpha) {
        finish();
        q.fillStyle = hex;
        q.globalAlpha = alpha;
        q.beginPath();
      },
      dot(x, y, r) {
        if (r < 1) q.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
        else {
          q.moveTo(x + r, y);
          q.arc(x, y, r, 0, 7);
        }
      },
      end: finish
    };
  }

  function choose() {
    let gl = null;
    try {
      gl = canvas.getContext('webgl', { antialias: false, depth: false, powerPreference: 'high-performance' });
    } catch {
      // no graphics chip for us
    }
    return (gl && withChip(gl)) || plain();
  }
  function plain() {
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    return withoutChip(canvas.getContext('2d'));
  }

  let painter = choose();
  // a phone can take the graphics chip away from a page that was in the background for long
  canvas.addEventListener('webglcontextlost', () => {
    painter = plain();
    if (measures) api.size(...measures);
  });

  const api = {
    size(w, h, zoom) {
      measures = [w, h, zoom];
      const sharp = Math.min(Math.min(devicePixelRatio || 1, sharpest) * zoom, Math.sqrt(9e6 / (w * h)));
      canvas.width = Math.round(w * sharp);
      canvas.height = Math.round(h * sharp);
      painter.size(w, h, sharp);
    },
    coarser() {
      if (sharpest <= 1.25 || (devicePixelRatio || 1) <= 1.25) return false;
      sharpest = sharpest > 1.5 ? 1.5 : 1.25;
      return true;
    },
    begin: () => painter.begin(),
    colour: (hex, alpha) => painter.colour(hex, alpha),
    dot: (x, y, r) => painter.dot(x, y, r),
    end: () => painter.end()
  };
  return api;
})();
