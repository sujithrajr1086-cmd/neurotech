export type NetworkController = {
  dispose: () => void;
  select: (value: boolean) => void;
};
type Options = {
  level: number;
  canPromote: boolean;
  onLevel: (level: number) => void;
};
export function renderNetwork(
  canvas: HTMLCanvasElement,
  options: Options,
): NetworkController | undefined {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return;
  const vs = gl.createShader(gl.VERTEX_SHADER)!,
    fs = gl.createShader(gl.FRAGMENT_SHADER)!;
  gl.shaderSource(
    vs,
    `attribute vec3 p;uniform float angle;uniform float aspect;uniform vec2 pointer;varying float depth;void main(){float c=cos(angle),s=sin(angle);vec3 r=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);float t=.18+pointer.y*.08;vec3 v=vec3(r.x,r.y*cos(t)-r.z*sin(t),r.y*sin(t)+r.z*cos(t));float k=2.8/(3.-v.z*.3);gl_Position=vec4((v.x*k+pointer.x*.035)/aspect,v.y*k,0.,1.);depth=(v.z+1.)*.5;}`,
  );
  gl.compileShader(vs);
  gl.shaderSource(
    fs,
    `precision mediump float;varying float depth;uniform float glow;void main(){gl_FragColor=vec4(.02,.32+depth*.18,.7,(.22+depth*.58)*glow);}`,
  );
  gl.compileShader(fs);
  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const pos = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 0, 0);
  const angleUniform = gl.getUniformLocation(program, "angle"),
    aspect = gl.getUniformLocation(program, "aspect"),
    pointer = gl.getUniformLocation(program, "pointer"),
    glow = gl.getUniformLocation(program, "glow");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  let level = options.level,
    vertexCount = 0,
    frame = 0,
    visible = false,
    disposed = false,
    selected = false,
    angle = 0.6,
    elapsed = 0,
    last = 0,
    lastDraw = 0,
    samples = 0,
    slow = 0,
    promoted = false,
    px = 0,
    py = 0;
  function geometry() {
    const rows = level === 3 ? 21 : level === 2 ? 13 : 8,
      cols = rows * 2,
      lines: number[] = [];
    function p(i: number, j: number) {
      const a = (Math.PI * i) / rows,
        b = (2 * Math.PI * j) / cols;
      return [
        0.62 * Math.sin(a) * Math.cos(b),
        0.62 * Math.cos(a),
        0.62 * Math.sin(a) * Math.sin(b),
      ];
    }
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < cols; j++) {
        lines.push(...p(i, j), ...p(i, (j + 1) % cols));
        if (i < rows) lines.push(...p(i, j), ...p(i + 1, j));
      }
    vertexCount = lines.length / 3;
    gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(lines), gl!.STATIC_DRAW);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, level === 3 ? 1.5 : 1);
    canvas.width = Math.max(1, canvas.clientWidth * ratio);
    canvas.height = Math.max(1, canvas.clientHeight * ratio);
    gl!.viewport(0, 0, canvas.width, canvas.height);
  }
  function draw() {
    if (disposed || !visible || document.hidden) return;
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.uniform1f(angleUniform, angle);
    gl!.uniform1f(aspect, canvas.width / canvas.height);
    gl!.uniform2f(pointer, level === 3 ? px : 0, level === 3 ? py : 0);
    gl!.uniform1f(
      glow,
      selected
        ? 1.1
        : level === 2
          ? 0.9 + Math.sin(elapsed * 0.0005) * 0.06
          : 1,
    );
    gl!.drawArrays(gl!.LINES, 0, vertexCount);
  }
  function quality(next: number) {
    level = next;
    options.onLevel(level);
    if (!level) {
      dispose();
      return;
    }
    geometry();
    resize();
    draw();
  }
  function tick(t: number) {
    frame = 0;
    if (disposed || !visible || document.hidden || selected) return;
    const dt = last ? t - last : 16;
    last = t;
    elapsed += dt;
    samples++;
    if (dt > 55) slow++;
    if (samples >= 90) {
      if (slow > 25) {
        quality(level - 1);
        promoted = true;
      } else if (!promoted && options.canPromote && level === 2) {
        quality(3);
        promoted = true;
      }
      samples = 0;
      slow = 0;
      if (disposed) return;
    }
    if (t - lastDraw > (level === 1 ? 120 : level === 2 ? 66 : 32)) {
      if (level === 3) angle += Math.min(dt, 50) * 0.00005;
      draw();
      lastDraw = t;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (disposed) return;
    if (visible && !document.hidden) {
      draw();
      if (!selected) frame = requestAnimationFrame(tick);
    }
  }
  const io = new IntersectionObserver(
    ([e]) => {
      visible = e.intersectionRatio >= 0.2;
      sync();
    },
    { threshold: [0, 0.2] },
  );
  io.observe(canvas);
  const ro = new ResizeObserver(() => {
    resize();
    draw();
  });
  ro.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  const move = (e: PointerEvent) => {
    if (level !== 3 || e.pointerType === "touch" || selected) return;
    const r = canvas.getBoundingClientRect();
    px = (e.clientX - r.left) / r.width - 0.5;
    py = (e.clientY - r.top) / r.height - 0.5;
  };
  const leave = () => {
    px = 0;
    py = 0;
  };
  const lost = () => {
    options.onLevel(0);
    dispose();
  };
  canvas.parentElement!.addEventListener("pointermove", move);
  canvas.parentElement!.addEventListener("pointerleave", leave);
  canvas.addEventListener("webglcontextlost", lost);
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", sync);
    canvas.parentElement?.removeEventListener("pointermove", move);
    canvas.parentElement?.removeEventListener("pointerleave", leave);
    canvas.removeEventListener("webglcontextlost", lost);
    gl!.deleteBuffer(buffer);
    gl!.deleteProgram(program);
    gl!.deleteShader(vs);
    gl!.deleteShader(fs);
  }
  geometry();
  resize();
  options.onLevel(level);
  return {
    dispose,
    select(value) {
      selected = value;
      sync();
    },
  };
}
