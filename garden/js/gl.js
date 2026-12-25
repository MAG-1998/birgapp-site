// Two small helpers for WebGL.
export function bind(gl, unit, texture) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
}

// Compiles a program and lists its uniforms by name.
export function program(gl, vs, fs) {
  const p = { id: gl.createProgram() };
  for (const [kind, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p.id, s);
  }
  gl.linkProgram(p.id);
  if (!gl.getProgramParameter(p.id, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p.id));
  for (let i = 0; i < gl.getProgramParameter(p.id, gl.ACTIVE_UNIFORMS); i++) {
    const name = gl.getActiveUniform(p.id, i).name.replace('[0]', '');
    p[name] = gl.getUniformLocation(p.id, name);
  }
  return p;
}
