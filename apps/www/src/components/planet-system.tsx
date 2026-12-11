import { useEffect, useRef } from "react";

import still from "#/assets/orbit.png";
import fragment from "#/assets/planet.frag?raw";

// A full-screen triangle supplies one camera ray per pixel to the scene shader.
const vertex = `#version 300 es
void main() {
  gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
}`;

function coordinate(angle: number, positive: string, negative: string) {
  return `${Math.abs((angle * 180) / Math.PI).toFixed(1)}°${angle < 0 ? negative : positive}`;
}

function createScene(gl: WebGL2RenderingContext, phase: number, readout: HTMLSpanElement) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Planet renderer:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const seconds = gl.getUniformLocation(program, "seconds");
  const moonPhase = gl.getUniformLocation(program, "moonPhase");
  const planetSpin = gl.getUniformLocation(program, "planetSpin");
  const nadir = gl.getUniformLocation(program, "nadir");
  let nextReading = 0;
  return {
    draw(time: number) {
      const orbit = (time * 2 * Math.PI) / 24_000;
      // Seven rotations in 41 passes keep the 8.8° track spacing inside the narrower lens footprint.
      const spin = (orbit * 7) / 41;
      const angle = orbit + 2 * phase + Math.PI / 2;
      // Lens direction before axial tilt. The ground point is its antipode.
      const x = Math.sin(angle) * Math.sin(0.32);
      const y = Math.cos(angle);
      const z = Math.sin(angle) * Math.cos(0.32);
      gl.uniform1f(seconds, time / 1000);
      gl.uniform1f(moonPhase, orbit / 2 + phase);
      gl.uniform1f(planetSpin, spin);
      gl.uniform3f(nadir, x, y, z);
      if (time >= nextReading) {
        const longitude = Math.atan2(-x, -z) - spin;
        const wrapped = Math.atan2(Math.sin(longitude), Math.cos(longitude));
        readout.textContent = `${coordinate(Math.asin(-y), "N", "S")}  ${coordinate(wrapped, "E", "W")}`;
        nextReading = time + 100;
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}

export function PlanetSystem() {
  const figureRef = useRef<HTMLElement>(null);
  const positionRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const figure = figureRef.current;
    const readout = positionRef.current;
    if (!canvas || !figure || !readout) return;
    const showStill = () => {
      canvas.hidden = true;
      const stillImage = figure.querySelector("img.still");
      if (stillImage instanceof HTMLImageElement && stillImage.complete) figure.dataset.ready = "";
      else stillImage?.addEventListener("load", reveal, { once: true });
    };
    function reveal() {
      if (figureRef.current) figureRef.current.dataset.ready = "";
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createScene> = null;
    let visible = false;
    let frame = 0;
    // Start on the arc where both bodies are visible.
    const phase = 0.65 + Math.random() * (Math.PI - 1.3);
    let elapsed = 0;
    let previous = 0;

    const draw = (now: number) => {
      elapsed += now - previous;
      previous = now;
      scene?.draw(elapsed);
      frame = requestAnimationFrame(draw);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      if (reduced.matches) {
        return showStill();
      }
      if (!scene) {
        const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
        if (!gl) return showStill();
        scene = createScene(gl, phase, readout);
        if (!scene) return showStill();
      }
      previous = performance.now();
      draw(previous);
      canvas.hidden = false;
      reveal();
    };
    const lost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(frame);
      showStill();
      scene = null;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      update();
    });
    observer.observe(figure);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", update);
    return () => {
      figure.querySelector("img.still")?.removeEventListener("load", reveal);
      observer.disconnect();
      reduced.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", update);
      cancelAnimationFrame(frame);
      scene?.dispose();
    };
  }, []);

  return (
    <figure ref={figureRef} className="planet-system">
      <canvas
        ref={canvasRef}
        hidden
        className="absolute inset-0 h-auto w-full"
        width={600}
        height={594}
        aria-hidden="true"
      />
      <img className="still absolute inset-0 w-full" src={still} width={300} height={265} alt="" />
      <figcaption className="downlink">
        <svg className="glass" viewBox="-2 -32 220 186" aria-hidden="true">
          <defs>
            <linearGradient id="glass-tint" x1="0" y1="0" x2=".65" y2="1">
              <stop stopColor="#13657c" stopOpacity=".88" />
              <stop offset=".52" stopColor="#113854" stopOpacity=".78" />
              <stop offset="1" stopColor="#0b4159" stopOpacity=".9" />
            </linearGradient>
          </defs>
          <path
            fill="url(#glass-tint)"
            stroke="#baffff"
            strokeOpacity=".8"
            strokeWidth="1.5"
            d="M-1 105 V-8 Q-1-14 3-18 L11-26 Q15-30 21-30 H80 Q86-30 90-26 L111-5 Q115-1 121-1 H200 Q206-1 210 3 L213 6 Q217 10 217 16 V130 Q217 136 213 140 L205 148 Q201 152 195 152 H46 Q39 152 34 147 L4 117 Q-1 112-1 105 Z"
          />
        </svg>
        <span className="feed-id">SAT-01</span>
        <span className="coordinates" ref={positionRef} />
      </figcaption>
    </figure>
  );
}
