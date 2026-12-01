import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import type { SectionId } from "../data";

// Camera position, look-at target, and how far (fraction of screen width) the picture is
// pushed to the right so the text column on the left stays clear.
type Pose = { pos: [number, number, number]; look: [number, number, number]; shift: number };

const ABOUT: Pose = { pos: [4.2, 3.6, 5.2], look: [0.15, 1.65, -0.9], shift: 0.2 };
const BOARD: Pose = { pos: [4.6, 3.5, 1.6], look: [2.45, 2.95, -2.5], shift: 0.2 };

export const POSES: Record<SectionId, Pose> = {
  home: { pos: [6.6, 4.8, 8.3], look: [0.3, 1.6, -0.9], shift: 0.1 },
  about: ABOUT,
  projects: ABOUT, // the projects page covers the room, so keep the camera where it was
  experience: BOARD,
  leadership: BOARD,
  education: { pos: [-0.2, 3.5, 1.6], look: [-2.0, 2.85, -2.4], shift: 0.2 },
  hobbies: { pos: [1.2, 2.9, 2.0], look: [-3.5, 2.7, 0.2], shift: 0.2 },
  music: ABOUT,
  contact: { pos: [5.9, 3.1, 7.1], look: [0.15, 1.5, -0.7], shift: 0.2 },
};

export default function CameraRig({ section }: { section: SectionId }) {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(...POSES.home.look));
  const offset = useRef({ x: 0, y: 0 });
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const pose = POSES[section];
    const k = 2.4;
    const portrait = size.width < size.height;
    const mobile = size.width < 820;
    // On a portrait screen the room is too wide, so pull the wide shots back.
    const back = (section === "home" || section === "contact") && portrait ? 1.55 : 1;
    const px = pose.look[0] + (pose.pos[0] - pose.look[0]) * back;
    const py = pose.look[1] + (pose.pos[1] - pose.look[1]) * back;
    const pz = pose.look[2] + (pose.pos[2] - pose.look[2]) * back;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, px, k, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, py, k, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, pz, k, dt);
    target.set(...pose.look);
    look.current.x = THREE.MathUtils.damp(look.current.x, target.x, k, dt);
    look.current.y = THREE.MathUtils.damp(look.current.y, target.y, k, dt);
    look.current.z = THREE.MathUtils.damp(look.current.z, target.z, k, dt);
    camera.lookAt(look.current);

    const wantX = mobile ? 0 : -size.width * pose.shift;
    const wantY = mobile ? (section === "home" ? -size.height * 0.1 : section === "contact" ? size.height * 0.3 : size.height * 0.22) : 0;
    offset.current.x = THREE.MathUtils.damp(offset.current.x, wantX, k, dt);
    offset.current.y = THREE.MathUtils.damp(offset.current.y, wantY, k, dt);
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(offset.current.x) > 0.5 || Math.abs(offset.current.y) > 0.5) {
      cam.setViewOffset(size.width, size.height, offset.current.x, offset.current.y, size.width, size.height);
    } else {
      cam.clearViewOffset();
    }
  });
  return null;
}
