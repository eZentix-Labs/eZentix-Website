/*
 * The restaurant on the Zen OS page.
 *
 * One small building that changes as the visitor scrolls: a busy evening, a bad
 * evening, then the same place running on Zen OS. Everything purple in the
 * scene is something eZentix brings: staff aprons, the checklist, order
 * tickets, the owner's phone, the sign.
 *
 * All solids share one vertex-coloured material and are merged, so the whole
 * place is about forty draw calls.
 */
import { BoxGeometry, Color, ConeGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { bhar, between, C, clamp, createWorld, cyl, ease, lerp, part, pick, place, rbox, SHIRT, SKIN } from './kit.js'

const TABLES = [-3.7, 0.4, 4.5].flatMap((x) => [[x, 0.25], [x, 3.25]])
const SEAT = [[-1.02, -0.42], [-1.02, 0.42], [1.02, -0.42], [1.02, 0.42]]
const PASS = [-2.6, 1.6, -2.35]

/* [azimuth, elevation, width, height, target x, y, z] and how much of each thing is there. */
const SHOTS = [
  { cam: [44, 31, 20.5, 14.5, -0.3, 1.0, 1.1], guests: 0.8, staff: 1, mess: 0, light: 1, tech: 1, list: 1, phone: 0, queue: 0 },
  { cam: [36, 29, 16.5, 11.5, -0.9, 0.5, 1.6], guests: 0.22, staff: 0.2, mess: 1, light: 0, tech: 0, list: 0, phone: 0, queue: 0 },
  { cam: [30, 25, 14, 9.6, -2.4, 0.9, -0.2], guests: 0.5, staff: 1, mess: 0, light: 0.7, tech: 1, list: 0, phone: 0, queue: 0 },
  { cam: [28, 29, 17.5, 12, -2.4, 0.9, 2.3], guests: 0.65, staff: 1, mess: 0, light: 0.85, tech: 1, list: 1, phone: 1, queue: 0 },
  { cam: [44, 31, 21.5, 15, -0.3, 1.0, 1.6], guests: 1, staff: 1, mess: 0, light: 1.15, tech: 1, list: 1, phone: 1, queue: 1 },
]

export function createScene(canvas, options) {
  const world = createWorld(canvas, options)
  const { scene, mat, add, person, peacock, ground } = world

  /* ---------- the building ---------- */
  const b = []
  b.push(part(rbox(14.4, 0.7, 10.4, 0.16), C.edge, 0, -0.36, 0))
  b.push(part(rbox(14.1, 0.1, 10.1, 0.05), C.floor, 0, 0, 0))
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) b.push(part(new BoxGeometry(1.5, 0.02, 1.4), C.tile, -6 + i * 1.5, 0.05, -4.2 + j * 1.4))
  b.push(part(rbox(14.4, 0.4, 2.6, 0.14), C.path, 0, -0.51, 6.5))
  // walls: the back, and a low side with a serving window
  b.push(part(rbox(14.2, 3.3, 0.28, 0.08), C.wall, 0, 1.65, -5))
  b.push(part(rbox(14.4, 0.16, 0.4, 0.06), C.wallTop, 0, 3.36, -5))
  b.push(part(rbox(0.28, 2.1, 6.2, 0.08), C.wall, -7, 1.05, -2))
  b.push(part(rbox(0.4, 0.14, 6.3, 0.06), C.wallTop, -7, 2.16, -2))
  for (let i = 0; i < 28; i++) b.push(part(rbox(0.44, 0.95, 0.06, 0.02), i % 2 ? C.wood : C.woodDark, -6.75 + i * 0.5, 0.52, -4.83))
  // kitchen
  b.push(part(rbox(5.4, 1.0, 0.9), C.steel, -3.9, 0.52, -4.25), part(rbox(5.5, 0.1, 1.0, 0.04), C.dark, -3.9, 1.07, -4.25))
  b.push(part(rbox(4.6, 1.05, 0.7), C.wood, -3.5, 0.55, -2.35), part(rbox(4.8, 0.1, 0.86, 0.04), C.woodDark, -3.5, 1.12, -2.35))
  b.push(part(cyl(0.5, 0.3, 0.24, 26), C.dark, -5.2, 1.26, -4.2), part(new SphereGeometry(0.4, 18, 8, 0, 6.3, 0, 1.4), C.food, -5.2, 1.06, -4.2))
  b.push(part(cyl(0.36, 0.36, 0.5, 24), C.steel, -4.0, 1.37, -4.25), part(cyl(0.39, 0.39, 0.05, 24), C.dark, -4.0, 1.64, -4.25))
  b.push(part(cyl(0.42, 0.58, 1.05, 24), C.clay, -6.25, 0.55, -2.9), part(new TorusGeometry(0.38, 0.09, 10, 26), C.woodDark, -6.25, 1.08, -2.9, Math.PI / 2))
  b.push(part(rbox(3.6, 0.08, 0.5, 0.03), C.woodDark, -3.6, 2.35, -4.65))
  for (let i = 0; i < 7; i++) b.push(part(i % 3 ? cyl(0.17, 0.15, 0.3 + (i % 2) * 0.12, 16) : cyl(0.2, 0.14, 0.22, 16), [C.steel, C.clay, C.cloth][i % 3], -5.1 + i * 0.5, 2.55, -4.62))
  // hanging rail for tickets
  b.push(part(cyl(0.03, 0.03, 4.4, 8), C.dark, -3.5, 2.05, -2.35, 0, 0, Math.PI / 2))
  for (const x of [-5.6, -1.4]) b.push(part(cyl(0.035, 0.035, 0.95, 8), C.dark, x, 1.6, -2.35))
  // cash counter
  b.push(part(rbox(2.4, 1.1, 0.85), C.clay, 5.0, 0.58, -3.0), part(rbox(2.6, 0.1, 1.0, 0.04), C.woodDark, 5.0, 1.17, -3.0))
  b.push(part(cyl(0.16, 0.14, 0.34, 16), C.cloth, 4.2, 1.38, -2.9), part(cyl(0.16, 0.14, 0.26, 16), C.food, 4.55, 1.34, -3.1))
  // tables with cups and plates
  TABLES.forEach(([x, z], i) => {
    b.push(part(rbox(1.35, 0.12, 1.75, 0.05), C.wood, x, 0.86, z))
    for (const [dx, dz] of [[-0.5, -0.7], [0.5, -0.7], [-0.5, 0.7], [0.5, 0.7]]) b.push(part(cyl(0.05, 0.06, 0.82, 8), C.woodDark, x + dx, 0.44, z + dz))
    b.push(part(cyl(0.24, 0.17, 0.04, 22), C.cloth, x - 0.35, 0.95, z + 0.42), part(new SphereGeometry(0.15, 14, 6, 0, 6.3, 0, 1.5), C.food, x - 0.35, 0.93, z + 0.42))
    b.push(part(cyl(0.24, 0.17, 0.04, 22), C.cloth, x + 0.35, 0.95, z - 0.4), part(bhar(), C.clay, x + 0.3, 0.92, z + 0.45), part(bhar(), C.clay, x - 0.32, 0.92, z - 0.42))
    if (i % 2) b.push(part(cyl(0.05, 0.08, 0.34, 12), C.steel, x + 0.05, 1.08, z + 0.05))
  })
  // plants and lamp posts
  for (const [x, z, s] of [[-6.4, 4.3, 0.85], [6.4, -4.3, 0.9]]) {
    b.push(part(cyl(0.36 * s, 0.26 * s, 0.55 * s, 18), C.clay, x, 0.3 * s, z))
    for (let k = 0; k < 9; k++) b.push(part(new ConeGeometry(0.12 * s, 1.15 * s, 5), C.leaf, x + Math.cos(k * 2.4) * 0.22 * s, 1.0 * s, z + Math.sin(k * 2.4) * 0.22 * s, Math.sin(k * 2.4) * 0.45, 0, -Math.cos(k * 2.4) * 0.45))
  }
  const posts = [[-6.9, 4.9], [6.9, 4.9], [6.9, -4.9]]
  for (const [x, z] of posts) b.push(part(cyl(0.07, 0.09, 4.4, 10), C.woodDark, x, 2.2, z))
  // sign board on the wall
  b.push(part(rbox(4.9, 2.7, 0.2, 0.14), C.cloth, 1.6, 4.75, -5))
  for (const x of [0.1, 3.1]) b.push(part(rbox(0.16, 0.8, 0.16, 0.04), C.woodDark, x, 3.6, -5))
  add(b)

  peacock(2.15).position.set(1.6, 4.75, -4.9)
  ground(23, 21, -0.5, -0.76, 1.3)

  /* string lights */
  const bulbMat = new MeshBasicMaterial({ color: '#fff' })
  const bulbs = []
  const wire = []
  const run = (a, z) => {
    for (let i = 0; i <= 14; i++) {
      const t = i / 14
      const p = new Vector3().lerpVectors(a, z, t)
      p.y -= Math.sin(t * Math.PI) * 0.75
      bulbs.push(p)
      if (i) {
        const q = bulbs[bulbs.length - 2]
        const mid = p.clone().add(q).multiplyScalar(0.5)
        const g = cyl(0.014, 0.014, p.distanceTo(q), 5)
        const w = part(g, C.dark)
        w.applyMatrix4(new Matrix4().compose(mid, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), p.clone().sub(q).normalize()), new Vector3(1, 1, 1)))
        wire.push(w)
      }
    }
  }
  run(new Vector3(-6.9, 4.35, 4.9), new Vector3(6.9, 4.35, 4.9))
  run(new Vector3(6.9, 4.35, 4.9), new Vector3(6.9, 4.35, -4.9))
  add(wire, scene, false)
  const bulbMesh = new InstancedMesh(new SphereGeometry(0.095, 10, 8), bulbMat, bulbs.length)
  bulbs.forEach((p, i) => bulbMesh.setMatrixAt(i, new Matrix4().makeTranslation(p.x, p.y - 0.09, p.z)))
  scene.add(bulbMesh)

  /* ---------- things that move ---------- */
  const stoolGeo = mergeGeometries([
    part(cyl(0.27, 0.25, 0.1, 18), C.wood, 0, 0.5, 0),
    ...[0, 1, 2, 3].map((i) => part(cyl(0.032, 0.038, 0.5, 6), C.woodDark, Math.cos(i * 1.571 + 0.78) * 0.17, 0.25, Math.sin(i * 1.571 + 0.78) * 0.17)),
  ])
  const seats = TABLES.flatMap(([x, z], t) => SEAT.map(([dx, dz], s) => ({ x: x + dx, z: z + dz, face: dx < 0 ? Math.PI / 2 : -Math.PI / 2, t, s, r: Math.sin(t * 7.1 + s * 3.7) })))
  const stools = new InstancedMesh(stoolGeo, mat, seats.length)
  stools.castShadow = stools.receiveShadow = true
  stools.frustumCulled = false
  scene.add(stools)

  const scraps = Array.from({ length: 13 }, (_, i) => ({ x: Math.sin(i * 12.9) * 5.6, z: Math.cos(i * 7.3) * 2.6 + 1.6, r: i * 1.9 }))
  const scrapMesh = new InstancedMesh(mergeGeometries([part(new BoxGeometry(0.34, 0.012, 0.46), C.paper)]), mat, scraps.length)
  scrapMesh.receiveShadow = true
  scrapMesh.frustumCulled = false
  scene.add(scrapMesh)


  // guests fill seats in a scattered order; `at` is when each one arrives
  const order = [4, 13, 6, 21, 1, 14, 9, 16, 23, 2, 11, 18, 7, 20, 12, 0]
  const guests = order.map((n, i) => {
    const s = seats[n]
    const m = person({ skin: pick(SKIN, i * 3), shirt: pick(SHIRT, i * 5 + 1), seated: true, hair: i % 5 === 3 ? '#8b8078' : '#2b211b' })
    m.position.set(s.x, 0, s.z)
    m.rotation.y = s.face
    return { m, at: i / order.length, phase: i * 1.7 }
  })
  const chefMan = person({ skin: SKIN[1], shirt: C.cloth, apron: true, chef: true })
  const cashier = person({ skin: SKIN[0], shirt: '#efe4d2', apron: true })
  const waiters = [0, 1].map((i) => person({ skin: SKIN[i + 2], shirt: '#efe4d2', apron: true, tray: true }))
  const queue = [0, 1, 2, 3, 4].map((i) => person({ skin: pick(SKIN, i + 1), shirt: pick(SHIRT, i * 3 + 2) }))

  const LOOP = [[-1.65, -1.25], [2.45, -1.25], [2.45, 1.75], [-1.65, 1.75]]
  const LEGS = LOOP.map((p, i) => { const q = LOOP[(i + 1) % 4]; return Math.hypot(q[0] - p[0], q[1] - p[1]) })
  const TOTAL = LEGS.reduce((a, c) => a + c, 0)
  const onLoop = (d) => {
    d = ((d % TOTAL) + TOTAL) % TOTAL
    for (let i = 0; i < 4; i++) {
      if (d <= LEGS[i]) {
        const [p, q] = [LOOP[i], LOOP[(i + 1) % 4]]
        const t = d / LEGS[i]
        return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), Math.atan2(q[0] - p[0], q[1] - p[1])]
      }
      d -= LEGS[i]
    }
    return [LOOP[0][0], LOOP[0][1], 0]
  }

  // the checklist on the wall
  const board = new Group()
  add([part(rbox(1.9, 2.3, 0.09, 0.07), C.woodDark), part(rbox(1.7, 2.1, 0.1, 0.05), C.paper, 0, 0, 0.02), ...[0, 1, 2, 3].map((i) => part(rbox(0.95, 0.1, 0.03, 0.02), C.wallTop, 0.25, 0.68 - i * 0.46, 0.075))], board)
  const ticks = [0, 1, 2, 3].map((i) => {
    const t = add([part(rbox(0.09, 0.2, 0.05, 0.02), C.purple, -0.07, -0.03, 0, 0, 0, 0.75), part(rbox(0.09, 0.36, 0.05, 0.02), C.purple, 0.06, 0.03, 0, 0, 0, -0.6)], board, false)
    t.position.set(-0.5, 0.68 - i * 0.46, 0.1)
    return t
  })
  board.position.set(1.6, 1.95, -4.78)
  scene.add(board)

  // table cards, lit when a table has an order running
  const cards = TABLES.map(([x, z], i) => {
    const m = add([part(rbox(0.42, 0.52, 0.06, 0.05), C.purple), part(rbox(0.22, 0.06, 0.07, 0.02), C.paper, 0, 0.08, 0.01), part(rbox(0.22, 0.06, 0.07, 0.02), C.paper, 0, -0.06, 0.01)])
    m.position.set(x, 1.22, z)
    m.rotation.y = 0.7
    m.userData.table = i
    return m
  })
  // counter tablet
  add([part(rbox(0.75, 0.55, 0.06, 0.04), C.dark), part(rbox(0.65, 0.45, 0.07, 0.02), C.purple, 0, 0, 0.005)]).position.set(5.35, 1.52, -3.0)

  // the owner's phone
  const phone = new Group()
  add([part(rbox(2.5, 4.5, 0.26, 0.13), C.dark), part(rbox(2.24, 4.2, 0.27, 0.12), C.cloth, 0, 0, 0.012), part(rbox(1.2, 0.17, 0.04, 0.02), C.dark, -0.38, 1.72, 0.14)], phone)
  const cells = TABLES.map((_, i) => {
    const x = -0.52 + (i % 2) * 1.04
    const y = 1.0 - Math.floor(i / 2) * 1.12
    add([part(rbox(0.92, 0.98, 0.05, 0.02), C.purpleSoft, x, y, 0.14)], phone, false)
    const on = add([part(rbox(0.92, 0.98, 0.07, 0.03), C.purple), part(rbox(0.46, 0.1, 0.02, 0.01), C.paper, -0.12, 0.2, 0.04), part(rbox(0.3, 0.1, 0.02, 0.01), C.purpleLight, -0.2, -0.04, 0.04)], phone, false)
    on.position.set(x, y, 0.15)
    return on
  })
  phone.rotation.set(-0.2, 0.42, 0)
  scene.add(phone)

  // order tickets in flight and on the rail
  const slipGeo = mergeGeometries([part(rbox(0.42, 0.56, 0.03, 0.02), C.purple), ...[0.12, 0, -0.12].map((y) => part(new BoxGeometry(0.26, 0.045, 0.045), C.paper, 0, y, 0))])
  const slips = Array.from({ length: 8 }, () => {
    const m = new Mesh(slipGeo, mat)
    m.castShadow = true
    m.visible = false
    scene.add(m)
    return { m, t: -1, from: 0 }
  })
  const rail = Array.from({ length: 7 }, (_, i) => {
    const m = new Mesh(slipGeo, mat)
    m.castShadow = true
    m.position.set(-5.2 + i * 0.56, 1.76, -2.35)
    scene.add(m)
    return { m, on: i < 3 ? 1 : 0, s: 0 }
  })
  const busy = TABLES.map((_, i) => (i % 2 ? 1 : 0.0001))
  const pulse = TABLES.map(() => 0)

  // steam over the wok
  const steamMat = new MeshBasicMaterial({ color: '#fffaf2', transparent: true, opacity: 0.5, depthWrite: false })
  const steam = Array.from({ length: 5 }, (_, i) => { const m = new Mesh(new SphereGeometry(0.2, 12, 10), steamMat); m.userData.o = i / 5; scene.add(m); return m })

  /* ---------- state ---------- */
  let goal = 0
  let p = 0
  let time = 0
  let next = 0.6
  const tmp = new Object3D()

  function send(i) {
    const s = slips.find((x) => x.t < 0)
    if (!s) return
    s.t = 0
    s.from = i
    busy[i] = 1
    pulse[i] = 1
  }
  function update(dt) {
    time += dt
    p += (goal - p) * (1 - Math.exp(-dt * 5))
    const s = between(SHOTS, p)
    world.aim(s.cam, dt)
    world.setLight(s.light)
    bulbMat.color.set('#a08e78').lerp(new Color('#fff3c9'), clamp(s.light, 0, 1))

    seats.forEach((q, i) => {
      const m = s.mess
      const tipped = i === 5 || i === 15
      tmp.position.set(q.x + q.r * 0.5 * m, tipped ? 0.27 * m + 0.03 : 0.03, q.z + Math.cos(i * 5) * 0.38 * m)
      tmp.rotation.set(tipped ? 1.5 * m : 0, q.r * 2 * m, 0)
      tmp.updateMatrix()
      stools.setMatrixAt(i, tmp.matrix)
    })
    stools.instanceMatrix.needsUpdate = true
    scraps.forEach((q, i) => {
      const on = ease(s.mess * 1.8 - i / 16)
      tmp.position.set(q.x, 0.075, q.z)
      tmp.rotation.set(0, q.r, 0)
      tmp.scale.setScalar(Math.max(0.001, on))
      tmp.updateMatrix()
      scrapMesh.setMatrixAt(i, tmp.matrix)
    })
    tmp.scale.setScalar(1)
    scrapMesh.instanceMatrix.needsUpdate = true

    for (const g of guests) {
      const on = ease((s.guests - g.at) * 7)
      g.m.visible = on > 0.02
      g.m.scale.setScalar(Math.max(0.001, on))
      g.m.rotation.z = Math.sin(time * 1.3 + g.phase) * 0.035
    }
    const crew = (n) => ease(s.staff * 4.6 - n)
    place(chefMan, crew(0.0), -4.6 + Math.sin(time * 0.6) * 0.75, -3.3, Math.sin(time * 0.6) > 0.5 ? 0.2 : Math.PI)
    chefMan.position.y = Math.abs(Math.sin(time * 5)) * 0.03
    waiters.forEach((m, i) => {
      const [x, z, r] = onLoop(time * 1.15 + i * TOTAL * 0.5)
      let d = r - m.rotation.y
      d = Math.atan2(Math.sin(d), Math.cos(d))
      place(m, crew(1.4 + i), x, z, m.rotation.y + d * Math.min(1, dt * 8))
      m.position.y = Math.abs(Math.sin(time * 6 + i)) * 0.055
    })
    place(cashier, crew(3.2), 4.75, -3.85, Math.sin(time * 0.5) * 0.35)
    queue.forEach((m, i) => {
      const on = ease(s.queue * 6 - i)
      place(m, Math.min(1, on * 1.5), lerp(8.2, 5.6 - i * 1.15, on), 6.35, -Math.PI / 2 + Math.sin(time * 0.8 + i * 2) * 0.3)
      m.position.y = -0.31 + (on < 1 ? Math.abs(Math.sin(on * 14)) * 0.07 : 0)
    })

    board.scale.setScalar(Math.max(0.001, ease(s.list * 1.6)))
    board.visible = s.list > 0.02
    ticks.forEach((t, i) => t.scale.setScalar(Math.max(0.001, ease(s.list * 5 - i - 0.8))))

    // tickets
    next -= dt
    if (s.tech > 0.6 && next < 0) {
      next = 1.5
      send(Math.floor(Math.random() * TABLES.length))
    }
    for (const q of slips) {
      if (q.t < 0) continue
      q.t += dt / 1.35
      const t = Math.min(1, q.t)
      const e = t * t * (3 - 2 * t)
      const [x, z] = TABLES[q.from]
      q.m.visible = true
      q.m.position.set(lerp(x, PASS[0], e), lerp(1.4, 1.8, e) + Math.sin(t * Math.PI) * 2.1, lerp(z, PASS[2], e))
      q.m.rotation.set(0, 0.6 * (1 - e) + t * 6.283, Math.sin(t * Math.PI) * 0.3)
      if (t >= 1) {
        q.t = -1
        q.m.visible = false
        const free = rail.find((r) => !r.on)
        if (free) free.on = 1
        else rail.forEach((r, i) => { r.on = i === 6 ? 1 : 0 })
      }
    }
    for (const r of rail) {
      r.s += ((r.on && s.tech > 0.3 ? 1 : 0) - r.s) * (1 - Math.exp(-dt * 9))
      r.m.visible = r.s > 0.02
      r.m.scale.setScalar(Math.max(0.001, r.s))
    }
    cards.forEach((c, i) => {
      pulse[i] *= Math.exp(-dt * 3)
      busy[i] = Math.max(0, busy[i] - dt * 0.09)
      const on = ease(s.tech * 1.5 - 0.2)
      c.visible = on > 0.02
      c.scale.setScalar(Math.max(0.001, on * (1 + pulse[i] * 0.5)))
      c.position.y = 1.22 + pulse[i] * 0.25
      cells[i].scale.setScalar(Math.max(0.001, ease(busy[i] * 6)))
      cells[i].visible = busy[i] > 0.01
    })
    const ph = ease(s.phone)
    phone.visible = ph > 0.01
    phone.position.set(-5.5, lerp(-3.4, 1.95, ph), 6.75)
    phone.scale.setScalar(Math.max(0.001, 0.4 + ph * 0.6))

    steam.forEach((m) => {
      const t = (time * 0.35 + m.userData.o) % 1
      m.position.set(-5.2 + Math.sin(t * 5 + m.userData.o * 9) * 0.14, 1.4 + t * 1.5, -4.2)
      m.scale.setScalar(Math.max(0.001, Math.sin(t * Math.PI) * crew(0)))
    })
  }

  /* Which table is under a point given in -1..1 canvas space, or -1. */
  function hit(x, y) {
    const at = world.under(x, y, 0.9)
    return TABLES.findIndex(([tx, tz]) => Math.abs(at.x - tx) < 1.4 && Math.abs(at.z - tz) < 1.2)
  }

  return {
    ...world, update, send, hit, targets: TABLES.length,
    setGoal: (v) => { goal = v },
    jump: (v) => { goal = p = v },
    canSend: () => between(SHOTS, p).tech > 0.5,
  }
}
