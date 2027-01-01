// What is under the skin: muscle, ribs and guts, skull and brain, limb bones. From Castle Builder's js/flesh.js.
import * as T from 'three';
const hash = (x, y, z) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return q - Math.floor(q); };
export function fleshParts({ merge, lathe, at, tint, box, paint }) {
  const C = (h, k = 1) => new T.Color(h).multiplyScalar(k), RED = 0x9a1a16, BONE = 0xe3d6b8;
  const muscle = (g, f = 60) => paint(g, (x, y, z) => { const a = Math.atan2(x, z), s = .5 + .5 * Math.sin(a * 14 + y * 7 + Math.sin(y * 23) * .8); return C(s > .82 ? 0xc9685a : RED, .55 + s * .55 + hash(x, y, z) * .18); });
  const tube = (P, r, n = 8, m = 5) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => new T.Vector3(...p))), n, r, m);
  const body = lathe([[.001, 0], [.116, .0], [.128, .1], [.125, .3], [.152, .68], [.16, .84], [.1, .97], [.045, 1.04], [.001, 1.05]], 14); body.scale(1, 1, .72);
  const ribs = [tint(at(new T.CylinderGeometry(.02, .024, .98, 6), 0, .5, -.062), BONE), tint(box(.036, .34, .016, 0, .68, .092), BONE)];
  for (let i = 0; i < 7; i++) { const y = .47 + i * .066, w = .118 + Math.sin(i / 6 * 2.4) * .022, g = new T.TorusGeometry(1, .066, 3, 14).rotateX(Math.PI / 2); g.scale(w, .15, w * .7); ribs.push(paint(g.rotateX(.1).translate(0, y, 0), (x, y2, z) => C(hash(x, y2, z) > .72 ? 0xa84a38 : BONE, .92))); }
  ribs.push(tint(at(new T.SphereGeometry(.06, 6, 4).scale(1, 1.5, .8), -.045, .66, .015), 0x7d2a30), tint(at(new T.SphereGeometry(.06, 6, 4).scale(1, 1.5, .8), .05, .66, .015), 0x8a3238));
  for (let i = 0; i < 4; i++) ribs.push(tint(tube([[-.085, .12 + i * .075, .02], [-.03, .15 + i * .075, .07], [.03, .1 + i * .075, .062], [.09, .15 + i * .075, .01]], .026), [0xb5625a, 0xa24d4a, 0xc07468, 0x98423f][i]));
  const lump = (r, q) => { const g = new T.IcosahedronGeometry(r, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (hash(...[0, 1, 2].map(a => Math.round(p.array[i * 3 + a] * 300))) - .5) * q; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; };
  const skull = paint(new T.SphereGeometry(.094, 16, 12).scale(.9, 1.13, .99), (x, y, z) => Math.hypot(Math.abs(x) - .036, y - .012) < .02 && z > 0 ? C(0x1a0706) : y < -.045 && z > .03 ? (Math.abs(Math.sin(x * 170)) > .35 ? C(0xe8dcc0) : C(0x4a0f0c)) : C(hash(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40)) > .5 ? 0xd8c8a6 : 0xb0483a, .95));
  const limb = lathe([[.001, 0], [.044, .0], [.049, .2], [.039, .85], [.034, 1], [.001, 1.01]], 10);
  return { mbody: muscle(body), mribs: merge(ribs), mskull: skull, mbrain: paint(lump(.074, .3), (x, y, z) => C(hash(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)) > .5 ? 0xb8625e : 0x7a201c)), mflesh: muscle(limb), mbone: paint(lathe([[.001, -.01], [.026, 0], [.026, .06], [.014, .14], [.013, .86], [.024, .94], [.022, 1.02], [.001, 1.03]], 7), (x, y) => C(BONE, .85 + .15 * Math.sin(y * 40))) };
}
