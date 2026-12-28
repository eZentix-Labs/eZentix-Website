/* What both 3D scenes are built from: colours, painted solids, people, the
   peacock, the camera and the light. */
import {
  AmbientLight, BufferAttribute, CanvasTexture, CapsuleGeometry, Color, CylinderGeometry, DirectionalLight,
  ExtrudeGeometry, HemisphereLight, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, OrthographicCamera, PCFShadowMap, PlaneGeometry, Quaternion, Raycaster,
  Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js'
import { MARK } from './mark.js'

export const C = {
  floor: '#ddd2c0', tile: '#d2c5b0', edge: '#b9a88e', path: '#cfc7ba', wall: '#ece4d7', wallTop: '#d6cab6',
  wood: '#b07c4b', woodDark: '#80573a', clay: '#c27a4c', steel: '#cbc4ba', dark: '#3b322b', cloth: '#fbf6ee',
  leaf: '#7f8450', purple: '#5f259f', purpleLight: '#9a6fd0', purpleSoft: '#d9c8ef', paper: '#fffdf8', food: '#d99a4e',
}
export const SKIN = ['#8d5a3b', '#a56b45', '#754730', '#b57a52']
export const SHIRT = ['#e9dcc6', '#c08f63', '#8c6b52', '#d8b78c', '#6f5a4b', '#f3ead9', '#a9764f']

export const { lerp, clamp, smoothstep } = MathUtils
export const ease = (x) => smoothstep(clamp(x, 0, 1), 0, 1)

/* A painted, placed copy of a geometry, ready to merge. */
export function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone()
  g.deleteAttribute('uv')
  g.applyMatrix4(new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Object3D().rotation.set(rx, ry, rz)),
    new Vector3(1, 1, 1),
  ))
  const c = new Color(color)
  const n = g.attributes.position.count
  const a = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
  g.setAttribute('color', new BufferAttribute(a, 3))
  return g
}
export const rbox = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
export const cyl = (a, b, h, s = 20) => new CylinderGeometry(a, b, h, s)
export const bhar = () => new LatheGeometry([[0, 0], [0.075, 0], [0.12, 0.2], [0.1, 0.2], [0.06, 0.03], [0, 0.03]].map(([x, y]) => new Vector2(x, y)), 14)

export const pick = (a, i) => a[i % a.length]

/* A workspace: renderer, scene, one shared material, light, camera moves. */
export function createWorld(canvas, { still = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: still })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 90)
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 })
  const add = (parts, parent = scene, cast = true) => {
    const m = new Mesh(mergeGeometries(parts), mat)
    m.castShadow = cast
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  function person({ skin, shirt, hair = '#2b211b', apron, chef, seated, tray, bag }) {
    const p = []
    const y = seated ? 0.02 : 0
    if (!seated) for (const s of [-1, 1]) p.push(part(cyl(0.1, 0.09, 0.55, 10), C.dark, s * 0.12, 0.28, 0))
    else for (const s of [-1, 1]) p.push(part(rbox(0.17, 0.16, 0.5, 0.07), C.dark, s * 0.13, 0.62, 0.2), part(cyl(0.08, 0.08, 0.5, 8), C.dark, s * 0.13, 0.32, 0.42))
    p.push(part(new CapsuleGeometry(0.255, 0.42, 6, 16), shirt, 0, 0.94 + y, 0))
    if (apron) p.push(part(new CylinderGeometry(0.268, 0.285, 0.52, 18, 1, false, -1.2, 2.4), C.purple, 0, 0.82 + y, 0.012))
    p.push(part(new SphereGeometry(0.225, 20, 16), skin, 0, 1.54 + y, 0))
    p.push(part(new SphereGeometry(0.24, 20, 12, 0, 6.3, 0, 1.5), hair, 0, 1.58 + y, -0.03, -0.3))
    if (chef) p.push(part(cyl(0.23, 0.21, 0.16, 18), C.paper, 0, 1.78, 0), part(new SphereGeometry(0.27, 18, 12), C.paper, 0, 1.96, 0))
    else if (apron) p.push(part(cyl(0.235, 0.245, 0.11, 18), C.purple, 0, 1.72, 0), part(rbox(0.34, 0.03, 0.22, 0.01), C.purple, 0, 1.68, 0.24))
    for (const s of [-1, 1]) {
      const fwd = seated || (tray && s > 0) || chef
      p.push(part(new CapsuleGeometry(0.075, 0.36, 4, 10), shirt, s * 0.32, fwd ? 1.02 + y : 0.96, fwd ? 0.17 : 0, fwd ? -1.1 : 0, 0, fwd ? 0 : s * 0.14))
      p.push(part(new SphereGeometry(0.082, 10, 8), skin, s * (fwd ? 0.32 : 0.36), fwd ? 1.13 + y : 0.72, fwd ? 0.38 : 0))
    }
    if (tray) p.push(part(cyl(0.3, 0.28, 0.035, 22), C.steel, 0.3, 1.24, 0.46), part(bhar(), C.clay, 0.2, 1.25, 0.42), part(bhar(), C.clay, 0.42, 1.25, 0.5))
    if (bag) p.push(part(rbox(0.34, 0.4, 0.14, 0.03), C.cloth, 0.42, 0.52, 0.02))
    const m = add(p)
    m.visible = false
    return m
  }
  /* the peacock, cut from the logo, `size` units tall */
  function peacock(size) {
    const svg = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${MARK.map((d) => `<path d="${d}"/>`).join('')}</svg>`)
    const shapes = svg.paths.flatMap((p) => p.toShapes())
    const g = new ExtrudeGeometry(shapes, { depth: 1500, bevelEnabled: true, bevelSize: 90, bevelThickness: 110, bevelSegments: 2, curveSegments: 8 })
    g.computeBoundingBox()
    const c = g.boundingBox.getCenter(new Vector3())
    g.translate(-c.x, -c.y, 0)
    g.scale(size / 13240, size / 13240, size / 13240)
    return add([part(g, C.purple)])
  }

  /* soft ground shadow under the slab, tinted to the page */
  function ground(width, depth, x0, y, z0) {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const x = c.getContext('2d')
    x.filter = 'blur(16px)'
    x.fillStyle = 'rgba(96,66,34,.5)'
    x.fillRect(48, 52, 160, 156)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    const m = new Mesh(new PlaneGeometry(width, depth), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
    m.rotation.x = -Math.PI / 2
    m.position.set(x0, y, z0)
    scene.add(m)
  }

  const hemi = new HemisphereLight('#ffffff', '#b8a68e', 1.6)
  const amb = new AmbientLight('#fff8ee', 0.35)
  const sun = new DirectionalLight('#fff6e8', 2.6)
  sun.position.set(9, 15, 8)
  sun.target.position.set(0, 0, 0.5)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -11, near: 1, far: 40 })
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.03
  sun.shadow.radius = 5
  scene.add(hemi, amb, sun, sun.target)
  const setLight = (v) => { hemi.intensity = 1.15 + v * 0.65; sun.intensity = 0.8 + v * 1.5 }

  let w = 1
  let h = 1
  let aside = false
  const mouse = new Vector2()
  const look = new Vector2()

  /* cam: [azimuth, elevation, width, height, target x, y, z] */
  function aim(cam, dt) {
    look.lerp(mouse, 1 - Math.exp(-dt * 4))
    const az = MathUtils.degToRad(cam[0] + look.x * 5)
    const el = MathUtils.degToRad(cam[1] - look.y * 3)
    const aspect = w / h
    const half = Math.max(cam[3] / 2, cam[2] / 2 / aspect) * (aside ? 1.05 : 1)
    const side = aside ? half * aspect * 0.2 : 0 // room for the text column on wide screens
    camera.left = -half * aspect - side; camera.right = half * aspect - side; camera.top = half; camera.bottom = -half
    camera.position.set(cam[4] + Math.sin(az) * Math.cos(el) * 40, cam[5] + Math.sin(el) * 40, cam[6] + Math.cos(az) * Math.cos(el) * 40)
    camera.lookAt(cam[4], cam[5], cam[6])
    camera.updateProjectionMatrix()
  }

  const ray = new Raycaster()
  return {
    scene, mat, add, person, peacock, ground, setLight, aim,
    resize(width, height, dpr, beside = false) {
      aside = beside
      w = Math.max(1, width)
      h = Math.max(1, height)
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
    },
    render: () => renderer.render(scene, camera),
    pointer: (x, y) => mouse.set(x, y),
    /* Where a point in -1..1 canvas space meets the height y. */
    under(x, y, height) {
      ray.setFromCamera(new Vector2(x, y), camera)
      const { origin: o, direction: d } = ray.ray
      return new Vector3().copy(o).addScaledVector(d, (height - o.y) / d.y)
    },
    dispose() {
      scene.traverse((o) => { o.geometry?.dispose() })
      mat.dispose()
      renderer.dispose()
    },
  }
}

/* A place in the story: numbers between two neighbouring shots. */
export function between(shots, v) {
  const i = Math.min(shots.length - 2, Math.floor(clamp(v, 0, shots.length - 1)))
  const f = ease(clamp(v, 0, shots.length - 1) - i)
  const out = {}
  for (const k of Object.keys(shots[i])) out[k] = k === 'cam' ? shots[i].cam.map((n, j) => lerp(n, shots[i + 1].cam[j], f)) : lerp(shots[i][k], shots[i + 1][k], f)
  return out
}

export function place(m, on, x, z, ry, y = 0) {
  m.visible = on > 0.02
  m.scale.setScalar(Math.max(0.001, on))
  m.position.set(x, y, z)
  m.rotation.y = ry
}
