import { extend } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/** `<RoundedBox args={[w, h, d, segments, radius]} />` inside a mesh. R3F disposes it. */
export const RoundedBox = extend(RoundedBoxGeometry);
