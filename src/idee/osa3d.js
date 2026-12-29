// Osa en 3D. Un seul personnage, dessiné dans un calque transparent qui couvre l'écran :
// la caméra est en pixels, donc la page la place comme n'importe quel élément.
import {
  WebGLRenderer, Scene, OrthographicCamera, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, Color,
  HemisphereLight, DirectionalLight, BoxGeometry, SphereGeometry, CapsuleGeometry, TorusGeometry,
  CylinderGeometry, ConeGeometry, BufferAttribute, Shape, ExtrudeGeometry,
} from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const ROND = 2.28, CUBE = 16, H = .93 // H : elle est un peu plus large que haute
const surface = (x, y, p) => Math.max(0, 1 - Math.abs(x) ** p - Math.abs(y / H) ** p) ** (1 / p)
const clay = (color, roughness = .62) => new MeshStandardMaterial({ color, roughness })
const mix = (a, b, t) => a + (b - a) * t

function bodyGeometry() {
  let g = new BoxGeometry(2, 2, 2, 30, 30, 30)
  g.deleteAttribute('uv'); g.deleteAttribute('normal')
  g = mergeVertices(g, 1e-4)
  const shape = p => {
    const c = g.clone(), a = c.attributes.position
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i), l = Math.hypot(x, y, z), n = [x / l, y / l, z / l]
      const r = n.reduce((s, v) => s + Math.abs(v) ** p, 0) ** (-1 / p)
      a.setXYZ(i, n[0] * r, n[1] * r * H, n[2] * r * .96)
    }
    c.computeVertexNormals()
    return c
  }
  const round = shape(ROND), cube = shape(CUBE)
  round.morphAttributes.position = [cube.attributes.position]
  round.morphAttributes.normal = [cube.attributes.normal]
  return round
}

export function createOsa(canvas) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  const scene = new Scene(), camera = new OrthographicCamera(0, 1, 0, -1, -4000, 4000)
  const hemi = new HemisphereLight(0xffffff, 0xffb454, 2.15), key = new DirectionalLight(0xfff6e8, 1.75), rim = new DirectionalLight(0xffffff, .7)
  key.position.set(-.45, .8, 1.25); rim.position.set(1, .25, -.6)
  scene.add(hemi, key, rim)

  const osa = new Group(), skin = clay(0xfff8ea), ink = clay(0x17120f, .28)
  scene.add(osa)
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m }

  const body = add(osa, bodyGeometry(), skin)
  const face = new Group(); osa.add(face)
  const ball = new SphereGeometry(1, 28, 20), white = new MeshBasicMaterial({ color: 0xffffff }), pink = new MeshStandardMaterial({ color: 0xff9aa6, roughness: .9, transparent: true, opacity: .75 })
  const arc = new TorusGeometry(.12, .03, 10, 24, Math.PI)
  const eyes = [-1, 1].map(s => {
    const g = new Group(); g.userData.s = s; face.add(g)
    const open = add(g, ball, ink); open.scale.set(.105, .19, .06)
    const glint = add(g, ball, white, .03, .075, .055); glint.scale.setScalar(.026)
    const happy = add(g, arc, ink, 0, -.05, .02), sleep = add(g, arc, ink, 0, .02, .02)
    sleep.rotation.z = Math.PI
    return { g, open, glint, happy, sleep }
  })
  const cheeks = [-1, 1].map(s => { const m = add(face, ball, pink); m.scale.set(.12, .065, .02); m.userData.s = s; return m })
  const smile = add(face, new TorusGeometry(.1, .024, 10, 24, Math.PI), ink); smile.rotation.z = Math.PI
  const wow = add(face, ball, ink)

  const limb = new CapsuleGeometry(.135, .36, 8, 18); limb.translate(0, -.24, 0)
  const arms = [-1, 1].map(s => { const g = new Group(); g.position.set(s * .9, .02, .1); g.rotation.order = 'ZXY'; add(g, limb, skin); osa.add(g); g.userData.s = s; return g })
  const feet = [-1, 1].map(s => { const m = add(osa, ball, clay(0xf0e2c6)); m.scale.set(.25, .13, .33); m.userData.s = s; return m })

  /* accessoires */
  const acc = {}
  { // casque
    const g = acc.casque = new Group(), c = clay(0x05291a, .4)
    add(g, new TorusGeometry(1.07, .075, 14, 48, Math.PI), c).scale.y = 1.02
    for (const s of [-1, 1]) {
      const cup = add(g, new CylinderGeometry(.36, .36, .22, 36), c, s * 1.05, 0, 0); cup.rotation.z = Math.PI / 2
      const pad = add(g, new CylinderGeometry(.25, .25, .06, 36), clay(0xff7a59, .5), s * 1.18, 0, 0); pad.rotation.z = Math.PI / 2
    }
  }
  { // manette
    const g = acc.manette = new Group(), s = new Shape()
    s.moveTo(-.34, .2); s.lineTo(.34, .2); s.bezierCurveTo(.62, .2, .72, -.1, .68, -.32); s.bezierCurveTo(.64, -.5, .46, -.42, .32, -.18); s.lineTo(-.32, -.18)
    s.bezierCurveTo(-.46, -.42, -.64, -.5, -.68, -.32); s.bezierCurveTo(-.72, -.1, -.62, .2, -.34, .2)
    add(g, new ExtrudeGeometry(s, { depth: .12, bevelEnabled: true, bevelThickness: .06, bevelSize: .06, bevelSegments: 5, curveSegments: 18 }), clay(0x1f2c0f, .45), 0, 0, -.06)
    for (const x of [-.3, .3]) { const b = add(g, new CylinderGeometry(.095, .11, .12, 24), clay(0x4c6428, .5), x, .02, .17); b.rotation.x = Math.PI / 2 }
    ;[[0xff7a59, 0, .08], [0xffffff, 0, -.07]].forEach(([c, x, y]) => { add(g, ball, clay(c, .4), x, y, .13).scale.setScalar(.045) })
    g.position.set(0, -.4, 1.12); g.rotation.x = -.45
  }
  { // bonnet de nuit
    const g = acc.bonnet = new Group(), geo = new ConeGeometry(.74, 1.5, 40, 18, true), a = geo.attributes.position
    for (let i = 0; i < a.count; i++) { const k = (a.getY(i) + .75) / 1.5; a.setX(i, a.getX(i) + k * k * .85); a.setY(i, a.getY(i) - k * k * k * .62) }
    geo.computeVertexNormals()
    add(g, geo, clay(0x8b5cf6, .8), 0, .66, 0)
    const brim = add(g, new TorusGeometry(.74, .13, 16, 48), clay(0xfbddff, .9), 0, -.06, 0); brim.rotation.x = Math.PI / 2
    add(g, ball, clay(0xfbddff, .9), .9, .72, 0).scale.setScalar(.19)
    g.position.set(-.12, .74, 0); g.rotation.z = .14; g.scale.setScalar(.9)
  }
  let flames
  { // torche en blocs
    const g = acc.torche = new Group(), b = new BoxGeometry(1, 1, 1)
    add(g, b, clay(0x7a4a22, .9), 0, .1, 0).scale.set(.15, .85, .15)
    flames = [[0xff7a1a, .3, .62], [0xffb52e, .22, .84], [0xfff0a8, .13, .98]].map(([c, s, y]) => { const m = add(g, b, new MeshBasicMaterial({ color: c }), 0, y, 0); m.scale.setScalar(s); return m })
    g.position.set(1.36, -.1, .55); g.rotation.z = -.16
  }
  for (const [k, g] of Object.entries(acc)) { g.userData.s = g.scale.x; osa.add(g); g.visible = false }

  // état courant : tout glisse vers la valeur demandée, sauf la position (gérée par la page)
  const S = { cube: 0, mini: 0, aL: .35, aR: .35, fL: 0, fR: 0, lean: 0, happy: 0, sleep: 0, wow: 0, casque: 0, manette: 0, bonnet: 0, torche: 0, membres: 1, assise: 0 }
  let W = 0, HH = 0, blinkAt = 2, tmp = new Color()

  function resize() {
    W = canvas.clientWidth; HH = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    renderer.setSize(W, HH, false)
    camera.right = W; camera.bottom = -HH; camera.updateProjectionMatrix()
  }
  resize()
  // tout préparer maintenant, sinon chaque accessoire ferait un à-coup à sa première apparition
  scene.traverse(o => { o.visible = true })
  osa.scale.setScalar(.01); osa.position.set(-50, 50, 0)
  renderer.render(scene, camera)

  function render(o, t, dt) {
    const k = 1 - Math.exp(-dt * 11)
    for (const n in S) S[n] += ((o[n] ?? 0) - S[n]) * k
    S.mini = o.mini
    hemi.groundColor.lerp(tmp.set(o.tint), k)
    const u = o.w / 2, sq = o.squash || 0, breath = Math.sin(t * (o.sleep ? 1.7 : 2.6)) * (o.sleep ? .03 : .012)
    osa.position.set(o.x, -o.y, 0)
    osa.scale.set(u * (1 - sq * .7 - breath * .5), u * (1 + sq + breath), u)
    osa.rotation.set(o.pitch, o.yaw, -(o.roll || 0) - S.lean, 'ZYX')
    body.morphTargetInfluences[0] = S.cube

    const z = (x, y) => mix(surface(x, y, ROND), surface(x, y, CUBE), S.cube) * .96
    if (t > blinkAt + .13) blinkAt = t + 2 + Math.random() * 3
    const shut = t > blinkAt ? .08 : 1, fx = o.eyeX * .1, fy = .12 - o.eyeY * .08
    const big = 1 + S.mini * .55
    for (const e of eyes) {
      const x = e.g.userData.s * .3 + fx, y = fy + S.mini * -.04
      e.g.position.set(x, y, z(x, y)); e.g.rotation.set(-y * .5, x * .75 * (1 - S.cube), 0); e.g.scale.setScalar(big)
      const open = Math.max(0, 1 - S.happy * 1.6 - S.sleep * 1.6)
      e.open.visible = e.glint.visible = open > .05
      e.open.scale.y = .19 * shut * Math.max(.2, open); e.glint.visible &&= shut === 1 && S.mini < .5
      e.happy.visible = S.happy > .5; e.sleep.visible = S.sleep > .5
    }
    const detail = S.mini < .6
    for (const c of cheeks) { const x = c.userData.s * .56 + fx * .8, y = fy - .27; c.visible = detail; c.position.set(x, y, z(x, y)); c.rotation.y = x * .9 * (1 - S.cube) }
    { const x = fx, y = fy - .27; smile.visible = detail && S.wow < .5; smile.position.set(x, y + .03, z(x, y) + .005); wow.visible = detail && S.wow >= .5; wow.position.set(x, y - .02, z(x, y)); wow.scale.set(.075, .09 * S.wow, .03) }

    const m = S.membres * (1 - S.mini)
    arms.forEach((a, i) => { a.visible = m > .02; a.scale.setScalar(Math.max(.001, m)); a.position.x = a.userData.s * mix(.9, 1.0, S.cube); a.rotation.z = a.userData.s * (i ? S.aR : S.aL); a.rotation.x = -(i ? S.fR : S.fL) })
    feet.forEach((f, i) => {
      const swing = o.walk ? Math.sin(t * 11 + i * Math.PI) : 0, dangle = S.assise * Math.sin(t * 2.6 + i * 2.2)
      f.visible = m > .02
      f.position.set(f.userData.s * .4, -.9 + Math.max(0, swing) * .12 - S.assise * .02, .16 + swing * .28 + S.assise * .62)
      f.rotation.x = -S.assise * (1.05 + dangle * .28)
      f.scale.set(.25 * m, .13 * m, .33 * m)
    })
    for (const n in acc) { const v = S[n] * (1 - S.mini); acc[n].visible = v > .02; acc[n].scale.setScalar(Math.max(.001, v * acc[n].userData.s)) }
    flames.forEach((f, i) => { f.position.x = Math.sin(t * (9 + i * 3)) * .03 * i; f.rotation.y = t * (1.5 + i) })
    renderer.render(scene, camera)
  }
  return { render, resize }
}
