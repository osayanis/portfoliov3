// Les autres projets : des étiquettes qui tombent de l'encoche et s'empilent. On peut les lancer.
import Matter from 'matter-js'
const { Engine, Bodies, Body, Composite, Constraint, Sleeping } = Matter
const COULEURS = [['#3b0a1e', '#ffc9da'], ['#ff6f4e', '#2b0a00'], ['#fff', '#3b0a1e'], ['#b7a3ff', '#1a0b45'], ['#ffe06b', '#2b2200'], ['#6db5ff', '#04203f'], ['#9be8c0', '#05291a'], ['#c9ec6a', '#18240a']]

export default function tas(root, items, { onPick, onGrab, onBump }) {
  const engine = Engine.create({ enableSleeping: true, gravity: { y: 1.15 } }), world = engine.world
  let W = 0, H = 0, pills = [], osa = null, walls = [], hold = null, raf = 0, on = false, last = 0, rest = 0, dropped = false, timers = []

  root.innerHTML = items.map((it, i) => { const [f, e] = COULEURS[i % COULEURS.length]; return `<span class="etiquette" style="--f:${f};--e:${e}">${it.nom}</span>` }).join('')
  const els = [...root.children]

  function build() {
    Composite.clear(world, false); timers.forEach(clearTimeout); timers = []
    W = root.clientWidth; H = root.clientHeight
    const o = { isStatic: true, friction: .6 }
    walls = [Bodies.rectangle(W / 2, H + 60, W * 3, 120, o), Bodies.rectangle(-60, H / 2 - 2000, 120, H + 5000, o), Bodies.rectangle(W + 60, H / 2 - 2000, 120, H + 5000, o)]
    Composite.add(world, walls)
    pills = els.map((el, i) => {
      const w = el.offsetWidth, h = el.offsetHeight
      const b = Bodies.rectangle(W / 2 + (Math.random() - .5) * Math.min(160, W * .3), -80, w, h, { chamfer: { radius: h / 2 - 1 }, restitution: .3, friction: .35, frictionAir: .012, density: .0012, angle: (Math.random() - .5) * 1.2 })
      return { el, i, w, h, b }
    })
    const r = Math.min(78, W * .115)
    osa = { r, b: Bodies.circle(W / 2, -140, r, { restitution: .5, friction: .3, density: .0016, frictionAir: .008 }) }
    osa.b.isOsa = true
    dropped = false
    els.forEach(el => { el.style.visibility = 'hidden' })
  }
  function drop() {
    if (dropped) return
    dropped = true
    const go = [...pills.slice(0, 8), osa, ...pills.slice(8)]
    go.forEach((p, n) => timers.push(setTimeout(() => {
      Body.setVelocity(p.b, { x: (Math.random() - .5) * 13, y: 5 + Math.random() * 5 })
      Body.setAngularVelocity(p.b, (Math.random() - .5) * .16)
      if (p.el) p.el.style.visibility = ''
      Composite.add(world, p.b)
    }, 120 + n * 105)))
  }
  Matter.Events.on(engine, 'collisionStart', e => {
    for (const { bodyA: a, bodyB: b } of e.pairs) if (a.isOsa || b.isOsa) { const v = Math.hypot(a.velocity.x - b.velocity.x, a.velocity.y - b.velocity.y); if (v > 5) onBump(Math.min(.3, v / 45)) }
  })

  function loop(now) {
    raf = on ? requestAnimationFrame(loop) : 0
    rest = Math.min(50, rest + (last ? now - last : 16)); last = now
    for (; rest >= 1000 / 60; rest -= 1000 / 60) Engine.update(engine, 1000 / 60)
    for (const p of pills) p.el.style.transform = `translate(${p.b.position.x - p.w / 2}px, ${p.b.position.y - p.h / 2}px) rotate(${p.b.angle}rad)`
  }
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(loop) } }).observe(root)
  new IntersectionObserver(([e]) => { if (e.isIntersecting) drop() }, { threshold: .55 }).observe(root)

  const local = e => { const r = root.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  root.addEventListener('pointerdown', e => {
    const p = local(e), pill = pills.find(q => q.el === e.target)
    const b = pill?.b || (osa && Math.hypot(p.x - osa.b.position.x, p.y - osa.b.position.y) < osa.r ? osa.b : null)
    if (!b) return
    e.preventDefault()
    root.setPointerCapture(e.pointerId)
    pills.forEach(q => Sleeping.set(q.b, false)); Sleeping.set(osa.b, false)
    hold = { pill, start: p, moved: 0, c: Constraint.create({ pointA: p, bodyB: b, pointB: Matter.Vector.sub(p, b.position), stiffness: .14, damping: .12, length: 0 }) }
    Composite.add(world, hold.c)
    root.classList.add('tenu')
    if (b.isOsa) onGrab()
  })
  root.addEventListener('pointermove', e => { if (!hold) return; const p = local(e); hold.moved = Math.max(hold.moved, Math.hypot(p.x - hold.start.x, p.y - hold.start.y)); hold.c.pointA = p })
  const release = e => {
    if (!hold) return
    Composite.remove(world, hold.c)
    if (hold.pill && hold.moved < 7 && e.type === 'pointerup') { els.forEach(el => el.classList.toggle('choisie', el === hold.pill.el)); onPick(hold.pill.i) }
    hold = null; root.classList.remove('tenu')
  }
  root.addEventListener('pointerup', release); root.addEventListener('pointercancel', release)

  build()
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (Math.abs(root.clientWidth - W) > 2) { build(); if (on) drop() } }, 200) })
  return { osa: () => (dropped && osa.b.position.y > -90 ? { x: osa.b.position.x, y: osa.b.position.y, r: osa.r, a: osa.b.angle } : null) }
}
