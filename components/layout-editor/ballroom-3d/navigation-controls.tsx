import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import type { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ballroomPreviewCamera } from "@/lib/layout-3d/ballroom-camera";
import { isEditableTarget } from "@/lib/dom";

type OrbitControlsInstance = React.ComponentRef<typeof OrbitControls>;

const EYE_HEIGHT = 1.55;
const WALL_MARGIN = 0.4;
const LOOK_SPEED = 0.0042;
const PITCH_LIMIT = Math.PI / 2 - 0.06;

/** Moves the existing camera to a preset, without rebuilding the WebGL scene. */
export function CameraPreset({ view }: { view: ReturnType<typeof ballroomPreviewCamera> }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    const { camera } = get();
    camera.position.set(...view.position);
    camera.near = view.near;
    camera.far = view.far;
    if (camera instanceof THREE.PerspectiveCamera) camera.fov = view.fov;
    camera.lookAt(...view.target);
    camera.updateProjectionMatrix();
  }, [get, view]);
  return null;
}

/** Keys currently held, ignoring typing and released when the window loses focus. */
function useHeldKeys(): RefObject<Set<string>> {
  const keys = useRef(new Set<string>());
  useEffect(() => {
    const held = keys.current;
    const down = (e: KeyboardEvent) => {
      if (!isEditableTarget(e.target) && !e.metaKey && !e.ctrlKey) held.add(e.code);
    };
    const up = (e: KeyboardEvent) => void held.delete(e.code);
    const releaseAll = () => held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", releaseAll);
    };
  }, []);
  return keys;
}

/** Horizontal view direction, or null when the camera looks straight down. */
function horizontalForward(camera: THREE.Camera): THREE.Vector3 | null {
  const forward = camera.getWorldDirection(new THREE.Vector3()).setY(0);
  return forward.lengthSq() < 1e-6 ? null : forward.normalize();
}

/** Movement on the floor for WASD / arrow keys, relative to where the camera looks. */
function keyboardStep(
  keys: Set<string>,
  camera: THREE.Camera,
  distance: number,
): THREE.Vector3 | null {
  const axis = (positive: string[], negative: string[]) =>
    Number(positive.some((k) => keys.has(k))) - Number(negative.some((k) => keys.has(k)));
  const ahead = axis(["KeyW", "ArrowUp"], ["KeyS", "ArrowDown"]);
  const aside = axis(["KeyD", "ArrowRight"], ["KeyA", "ArrowLeft"]);
  if (ahead === 0 && aside === 0) return null;
  const forward = horizontalForward(camera);
  if (!forward) return null;
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
  return forward.multiplyScalar(ahead * distance).addScaledVector(right, aside * distance);
}

/**
 * First-person drag navigation (no pointer lock): left-drag to look around,
 * scroll wheel to glide forward / back, WASD / arrows to walk & strafe.
 */
export function WalkControls({
  startX,
  startZ,
  halfX,
  halfZ,
}: {
  startX: number;
  startZ: number;
  halfX: number;
  halfZ: number;
}) {
  const get = useThree((s) => s.get);
  const keys = useHeldKeys();

  const keepInside = useMemo(
    () => (camera: THREE.Camera) => {
      const { clamp } = THREE.MathUtils;
      camera.position.set(
        clamp(camera.position.x, WALL_MARGIN - halfX, halfX - WALL_MARGIN),
        EYE_HEIGHT,
        clamp(camera.position.z, WALL_MARGIN - halfZ, halfZ - WALL_MARGIN),
      );
    },
    [halfX, halfZ],
  );

  useEffect(() => {
    const { camera, gl } = get();
    const el = gl.domElement;
    let drag: { x: number; y: number } | null = null;
    // Start at eye height, facing the room centre.
    let yaw = Math.atan2(startX, startZ);
    let pitch = 0;
    camera.position.set(startX, EYE_HEIGHT, startZ);
    camera.rotation.set(0, yaw, 0, "YXZ");

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      yaw -= (e.clientX - drag.x) * LOOK_SPEED;
      pitch -= (e.clientY - drag.y) * LOOK_SPEED;
      pitch = THREE.MathUtils.clamp(pitch, -PITCH_LIMIT, PITCH_LIMIT);
      drag = { x: e.clientX, y: e.clientY };
      camera.rotation.set(pitch, yaw, 0, "YXZ");
    };
    // Pointer capture ends by itself on pointerup and pointercancel.
    const onUp = () => {
      drag = null;
      el.style.cursor = "grab";
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const forward = horizontalForward(camera);
      if (!forward) return;
      camera.position.addScaledVector(forward, -e.deltaY * 0.01);
      keepInside(camera);
    };

    el.style.cursor = "grab";
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      el.style.cursor = "";
    };
  }, [get, startX, startZ, keepInside]);

  useFrame(({ camera }, delta) => {
    const step = keyboardStep(keys.current, camera, 2.8 * delta);
    if (step) camera.position.add(step);
    keepInside(camera);
  });

  return null;
}

/**
 * Adds keyboard travel to Orbit mode: mouse still rotates/zooms, but W/A/S/D or
 * arrows glide the camera (and its orbit pivot) through the room so you can move
 * around instead of only circling a fixed point.
 */
export function OrbitKeyboardMove({ halfX, halfZ }: { halfX: number; halfZ: number }) {
  const keys = useHeldKeys();

  useFrame(({ camera, controls }, delta) => {
    // `makeDefault` on OrbitControls is what puts it here.
    const orbit = controls as OrbitControlsInstance | null;
    const step = orbit && keyboardStep(keys.current, camera, 3.4 * delta);
    if (!step) return;
    // Move the pivot, clamped to the room, then shift the camera by the same
    // amount so the orbit framing is preserved while travelling.
    const { clamp } = THREE.MathUtils;
    step.x = clamp(orbit.target.x + step.x, -halfX, halfX) - orbit.target.x;
    step.z = clamp(orbit.target.z + step.z, -halfZ, halfZ) - orbit.target.z;
    orbit.target.add(step);
    camera.position.add(step);
    orbit.update();
  });

  return null;
}
