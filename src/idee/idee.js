import './idee.css'
import { sound, updateEyes } from '../core.js'
import desk from './desk.js'
import drop from './drop.js'
import chemin from './chemin.js'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const theme = $('meta[name="theme-color"]')

/* ===== L'encoche ===== */
const ile = $('#ile'), bar = $('.ile-bar'), nav = $('#ile-nav'), left = $('.ile-l'), right = $('.ile-r'), slot = $('.ile-slot')
const live = { ms: 30, pct: 0, ere: 'Pierre' }
const hour = () => new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const widgets = {
  menu: () => '<span class="w-menu">Menu</span>',
  eq: () => '<span class="w-eq"><i></i><i></i><i></i><i></i></span>',
  ms: () => `${live.ms} ms`,
  pct: () => (live.pct === 100 ? 'Reçue' : `${live.pct} %`),
  heure: hour,
  ere: () => live.ere,
  lecture: () => '<svg class="w-lec" viewBox="0 0 12 12"><path d="M2.5 1.2v9.6L10.5 6z"/></svg>',
  nb: () => '13',
  annee: () => live.annee || '2021',
}
let section = null, open = false

// largeur de l'île : Osa reste au centre exact, le plus long des deux côtés décide
function fit() {
  const side = Math.max(left.firstElementChild?.offsetWidth || 0, right.firstElementChild?.offsetWidth || 0)
  ile.style.setProperty('--w', `${side * 2 + slot.offsetWidth + 60}px`)
  ile.style.setProperty('--h', `${bar.offsetHeight + nav.scrollHeight}px`)
}
function widget() {
  if (!section) return
  const html = open ? '<span>Fermer</span>' : `<span>${widgets[section.dataset.w]()}</span>`
  if (right.innerHTML !== html) { right.innerHTML = html; fit() }
}
const refresh = key => { if (section?.dataset.w === key) widget() }

function toggle(want = !open) {
  if (want === open) return
  open = want
  ile.classList.toggle('ouverte', open)
  bar.setAttribute('aria-expanded', open)
  nav.inert = !open
  widget()
  sound.click(open ? 1.15 : .95)
}
bar.addEventListener('click', () => toggle())
nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false) })
addEventListener('pointerdown', e => { if (open && !ile.contains(e.target)) toggle(false) })
addEventListener('keydown', e => { if (e.key === 'Escape' && open) { toggle(false); bar.focus() } })
ile.addEventListener('focusout', e => { if (open && e.relatedTarget && !ile.contains(e.relatedTarget)) toggle(false) })

/* ===== Couleur de la page : celle de la section au milieu de l'écran ===== */
const sections = $$('main > section')
const nappes = $('#nappes')
function verser(f, direct) {
  if (direct || calm) { nappes.style.background = f; nappes.replaceChildren(); return }
  const n = document.createElement('i')
  n.style.background = f
  nappes.append(n)
  const r = Math.hypot(innerWidth / 2, innerHeight) + 40
  n.animate([{ clipPath: 'circle(0px at 50% 0px)' }, { clipPath: `circle(${r}px at 50% 0px)` }], { duration: 780, easing: 'cubic-bezier(.45,0,.15,1)', fill: 'forwards' }).finished.then(() => {
    nappes.style.background = f
    while (nappes.firstChild && nappes.firstChild !== n) nappes.firstChild.remove()
    n.remove()
  }).catch(() => {})
}
function paint(s) {
  if (s === section) return
  const premiere = !section
  section = s
  const f = s.style.getPropertyValue('--f'), e = s.style.getPropertyValue('--e')
  verser(f, premiere)
  document.body.style.setProperty('--fond', f)
  document.body.style.setProperty('--encre', e)
  theme.content = f
  left.innerHTML = `<b>${s.dataset.nom}</b>`
  bar.setAttribute('aria-label', `${s.dataset.nom}, ouvrir le menu`)
  $$('a[href^="#"]', nav).forEach(a => a.getAttribute('href') === `#${s.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  right.innerHTML = ''
  widget()
}

/* ===== Osa fait la visite ===== */
const root = document.documentElement
const dessin = $('#osa'), corps = $('.osa-corps'), face = $('.osa-face'), bulle = $('#bulle')
const debut = $('[data-place="debut"]'), fin = $('[data-place="fin"]'), poses = new Map($$('.pose').map(p => [p.closest('section').id, p]))
const silex = $('#silex'), pano = $('.bande img'), marche = $('.bande .pose'), bureau = $('#bureau'), parcours = $('#parcours')
const ERES = ['Pierre', 'Antiquité', 'Moyen Âge', 'Futur']
const etapes = $$('#parcours li b').map(b => b.textContent)
const jeu = { v: 0, air: false }
let osa3d = null, pile = null, route = null

// ce qu'elle fait à chaque étape ; t = temps en secondes
const coucou = t => 2.55 + Math.sin(t * 9) * .32
const ROLES = {
  accueil: { mot: 'Descends, je viens avec toi.', geste: t => ({ aR: coucou(t), aL: .4 }) },
  osanotch: { mot: 'C’est ici que j’habite.', assise: true, geste: () => ({ assise: 1, aL: .75, aR: .75 }) },
  osadesk: { mot: 'À toi de jouer.', regard: [.8, -.1], geste: () => ({ manette: 1, fL: 1.05, fR: 1.05, aL: -.4, aR: -.4, lean: jeu.v * .2, wow: jeu.air ? 1 : 0 }) },
  osadrop: { mot: 'Je surveille les morceaux.', regard: [0, -.7], geste: t => live.pct > 0 && live.pct < 100 ? { aL: 1.9 + Math.sin(t * 11) * .7, aR: 1.9 - Math.sin(t * 11) * .7, wow: 1 } : live.pct === 100 ? { aL: 2.6, aR: 2.6, happy: 1 } : { aL: .5, aR: .5 } },
  osawallpaper: { geste: t => $('.wl-screen.playing') ? { bonnet: 1, happy: 1, lean: Math.sin(t * 4.2) * .13, aL: .9 + Math.sin(t * 4.2) * .4, aR: .9 - Math.sin(t * 4.2) * .4 } : { bonnet: 1, sleep: 1, lean: -.1, aL: .2, aR: .2 } },
  silex: { mot: 'Pourquoi je suis carrée ?', regard: [.7, 0], geste: () => ({ cube: 1, torche: 1, fR: .9, aR: .95, aL: .4 }) },
  openpod: { mot: 'Monte le son.', geste: t => ({ casque: 1, happy: 1, lean: Math.sin(t * 5) * .12, aL: .8 + Math.sin(t * 5) * .35, aR: .8 - Math.sin(t * 5) * .35 }) },
  reste: { geste: () => ({ membres: 0, wow: pris ? 1 : 0 }) },
  parcours: { geste: () => ({ membres: 0 }) },
  contact: { mot: 'Alors, on fait quoi ?', geste: t => ({ aL: coucou(t + .3), aR: coucou(t), happy: 1 }) },
}

const ressort = { x: 0, y: 0, w: 0, vx: 0, vy: 0, vw: 0, q: 0, vq: 0 }
const osa = { x: 0, y: 0, w: 28, roll: 0 }, look = { x: 0, y: -.4 }
let pointer = null, pris = false, cle = '', vol = false, clock = 0, last = 0, tick = 0, ravie = 0, tours = 0
const dits = new Set()
// la plus grande Osa qui tient en entier dans la place, bras levés compris, les pieds posés en bas
const chezElle = r => { const w = Math.min(r.height / 1.06, r.width / 1.42, 1100); return { w, x: r.left + r.width / 2, y: r.bottom - w * .53 } }
const ease = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a, b, t) => a + (b - a) * t

/* bulle */
let bulleT
function dire(mot, ms = 2600) {
  bulle.textContent = mot
  bulle.classList.add('vue')
  clearTimeout(bulleT)
  bulleT = setTimeout(() => bulle.classList.remove('vue'), ms)
}

function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(.034, last ? (now - last) / 1000 : .016)
  last = now; clock += dt; tick++
  const vh = innerHeight, vw = root.clientWidth, y = scrollY, max = root.scrollHeight - vh
  // toutes les lectures d'abord, les écritures ensuite
  const s = slot.getBoundingClientRect(), a = debut.getBoundingClientRect(), b = fin.getBoundingClientRect()
  const boxes = sections.map(el => el.getBoundingClientRect())
  let i = 0
  boxes.forEach((r, n) => { if (r.top < vh * .5) i = n })
  const id = sections[i].id, pr = poses.get(id)?.getBoundingClientRect()
  const sx = boxes[sections.indexOf(silex)], bx = boxes[sections.indexOf(bureau)], px = boxes[sections.indexOf(parcours)], pw = pano.offsetWidth

  /* où doit-elle être ? */
  const encoche = { cle: 'encoche', x: s.left + s.width / 2, y: s.top + s.height / 2 - 1, w: 27, roll: 0 }
  let but = encoche, role = ROLES[id]
  const go = ease(clamp(y / (vh * .7))), reste = boxes[boxes.length - 1].height - vh
  // sur un écran bas, le contact dépasse : elle ne sort qu'une fois les boutons passés
  const course = reste > 60 ? Math.min(vh * .62, reste) : vh * .62, back = ease(clamp((y - (max - course)) / course))
  if (open) but = { ...encoche, cle: 'menu' } // le menu s'ouvre : elle rentre, sinon elle le cacherait
  else if (go < 1 || back > 0) {
    const home = chezElle(back > 0 ? b : a), t = back > 0 ? 1 - back : go
    role = back > 0 ? ROLES.contact : ROLES.accueil
    but = { cle: 'encoche', x: mix(home.x, encoche.x, t), y: mix(home.y, encoche.y, t), w: mix(home.w, 27, t), roll: t * (1 - t) * (back > 0 ? 2.2 : -2.2) }
  } else if (id === 'reste' && pile && !sections[i].classList.contains('en-liste')) {
    const p = pile.osa(), r = boxes[i]
    if (p && r.top + p.y < vh + p.r && r.top + p.y > 0) but = { cle: id, x: r.left + p.x, y: r.top + p.y, w: p.r * 2.04, roll: p.a, libre: true }
  } else if (id === 'parcours' && route) {
    const p = route.at(clamp(vh * .56 - px.top, route.debut + 1, route.h - 1)), w = vw < 760 ? 58 : 104
    if (px.top + p.y > 70 && px.top + p.y < vh * .9) but = { cle: id, x: px.left + p.x, y: px.top + p.y, w, roll: p.l / (w / 2) }
  } else if (pr && pr.width && pr.bottom > pr.width * .8 + 44 && pr.bottom < vh + pr.width * .35) {
    but = { cle: id, x: pr.left + pr.width / 2, y: pr.bottom - pr.width * (role.assise ? .45 : .51), w: pr.width, roll: 0 }
  }

  /* elle saute d'un endroit à l'autre : l'écart se résorbe comme un ressort */
  const R = ressort
  if (but.cle !== cle) {
    if (cle) {
      R.x += osa.x - (but.x + R.x); R.y += osa.y - (but.y + R.y); R.w += osa.w - (but.w + R.w)
      R.vq += 2.4; vol = true
      if (!calm && (cle === 'encoche' || but.cle === 'encoche')) ile.animate([{ scale: '1' }, { scale: '1.05 1.2' }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
      if (calm) R.x = R.y = R.w = R.vq = 0
    }
    cle = but.cle
    bulle.classList.remove('vue')
    if (cle !== 'encoche' && cle !== 'menu' && role?.mot && !dits.has(id)) { dits.add(id); setTimeout(() => { if (cle === id) dire(role.mot) }, 620) }
  }
  for (let n = 0; n < 2; n++) {
    const h = dt / 2
    for (const [o, v] of [['x', 'vx'], ['y', 'vy'], ['w', 'vw']]) { R[v] += (-150 * R[o] - 18.5 * R[v]) * h; R[o] += R[v] * h }
    R.vq += (-300 * R.q - 15 * R.vq) * h; R.q += R.vq * h
  }
  if (vol && Math.hypot(R.x, R.y) < 14) { vol = false; R.vq -= 2.6 }
  osa.x = but.x + R.x; osa.y = but.y + R.y; osa.w = Math.max(20, but.w + R.w)
  tours *= Math.exp(-dt * 3.2)
  osa.roll = but.roll + clamp(R.vx * .00045, -.5, .5) + tours
  if (ravie > 0) ravie -= dt

  if (back === 1 && !open && !dits.has('contact')) { dits.add('contact'); dire(ROLES.contact.mot, 3400) }

  /* regard */
  const mini = clamp((66 - osa.w) / 32)
  let tx, ty
  if (pointer) { const dx = pointer.x - osa.x, dy = pointer.y - osa.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 280); tx = dx / d * k; ty = dy / d * k }
  else { const r = role?.regard || [Math.sin(clock * .7) * .5, but.cle === 'encoche' && go === 1 && !back ? .5 : -.15]; tx = r[0]; ty = r[1] }
  if (but.libre || id === 'parcours') { tx *= .4; ty *= .4 }
  look.x += (tx - look.x) * (1 - Math.exp(-dt * 9)); look.y += (ty - look.y) * (1 - Math.exp(-dt * 9))

  /* dessin */
  if (osa3d) {
    if (!open && but.cle !== 'encoche' || go < 1 || back > 0 || vol || tick % 2) {
      const out = mini < 1 && role, g = out ? role.geste(clock) : {}
      if (ravie > 0) Object.assign(g, { happy: 1, sleep: 0, wow: 0, manette: g.manette, aL: g.manette ? g.aL : 2.3, aR: g.manette ? g.aR : 2.3 })
      osa3d.render({ membres: 1, ...g, x: osa.x, y: osa.y, w: osa.w, roll: osa.roll, yaw: look.x * .5, pitch: look.y * .28, eyeX: look.x, eyeY: look.y, squash: clamp(R.q, -.3, .3), mini, walk: id === 'silex' && Math.abs(avance) > .02, tint: section?.style.getPropertyValue('--f') || '#ffb454' }, clock, dt)
    }
  } else {
    dessin.style.transform = `translate(${osa.x}px, ${osa.y}px) rotate(${osa.roll}rad) scale(${osa.w / 400})`
    face.style.transform = `translate(${look.x * 13}%, ${look.y * 11}%)`
  }
  if (bulle.classList.contains('vue')) {
    const right = osa.x < vw * .56, bw = bulle.offsetWidth
    const bxp = clamp(right ? osa.x + osa.w * .46 : osa.x - osa.w * .46 - bw, 12, vw - bw - 12)
    bulle.style.transform = `translate(${bxp}px, ${Math.max(56, osa.y - osa.w * (but.cle === 'encoche' ? .47 : .52) - (but.cle === 'encoche' ? 0 : 34))}px)`
  }

  /* le reste de la page suit le défilement */
  if (id === 'parcours' && route) {
    const n = Math.max(0, route.ys.filter(v => px.top + v < vh * .66).length - 1), an = etapes[n]
    if (an !== live.annee) { live.annee = an; refresh('annee') }
  }
  paint(sections[i])
  if (sx.top < vh && sx.bottom > 0) {
    const p = clamp(-sx.top / (sx.height - vh))
    avance += ((p - pas) / dt - avance) * .2; pas = p
    pano.style.transform = `translateX(${-p * (pw - vw)}px)`
    marche.style.left = `${mix(16, 78, p)}%`
    const era = ERES[Math.min(3, Math.floor(p * 4))]
    if (era !== live.ere) { live.ere = era; refresh('ere') }
  }
  if (bx.top < vh && bx.bottom > 0) bureau.style.setProperty('--p', clamp((-bx.top + vh * .25) / (bx.height - vh * .85)).toFixed(4))
}
let pas = 0, avance = 0
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return
  pointer = { x: e.clientX, y: e.clientY }
  document.body.classList.toggle('sur-osa', touche(e))
}, { passive: true })

/* on peut l'embêter */
const touche = e => osa.w > 50 && Math.hypot(e.clientX - osa.x, e.clientY - osa.y) < osa.w * .5 && !e.target.closest?.('a, button, input, .tas, .stage, .wd, .ile')
const PLAINTES = ['Ça chatouille !', 'Oui, je suis là.', 'Encore ?', 'Je travaille, moi.']
let coups = 0
addEventListener('click', e => {
  if (!touche(e)) return
  sound.click(.7)
  coups++; ravie = 1.1; ressort.vq -= 5
  if (coups % 5 === 0) { if (!calm) tours = Math.PI * 4; dire('Wiiii !') } else dire(PLAINTES[coups % 4], 1600)
  if (!osa3d && !calm) corps.animate([{ transform: 'none' }, { transform: 'scale(1.07,.9)' }, { transform: 'none' }], 500)
})

/* la 3D arrive après le premier affichage ; sans elle, le dessin simple reste */
if (!new URLSearchParams(location.search).has('2d')) import('./osa3d.js').then(m => {
  osa3d = m.createOsa($('#osa3d'))
  addEventListener('resize', () => osa3d.resize())
  root.classList.add('trois')
  setTimeout(() => { if (scrollY < 40) dire(ROLES.accueil.mot, 3400) }, 1100)
}).catch(() => {})

/* ===== Les noms géants remplissent la largeur ===== */
function geants() {
  for (const g of $$('.geant')) {
    const t = g.firstElementChild
    g.style.fontSize = '100px'
    const fs = Math.min((g.clientWidth / t.offsetWidth) * 100, innerHeight * .46)
    g.style.fontSize = ''
    g.closest('section').style.setProperty('--fs', `${fs.toFixed(1)}px`)
  }
}

/* ===== Les démos ===== */
const loaders = {
  notch: el => import('../demos/notch.js').then(m => {
    m.default(el, { sound, updateEyes })
    $$('.nd-file', el).forEach(b => { b.textContent = b.dataset.name })
  }),
  desk: el => desk(el, { onMove: (v, air) => { jeu.v = v; jeu.air = air }, onDelay: ms => { live.ms = ms; refresh('ms') } }),
  drop: el => drop(el, { sound, button: $('#envoyer'), onProgress: n => { live.pct = n; refresh('pct') } }),
  lock: el => import('../demos/lock.js').then(m => m.default(el, { sound })),
  wheel: el => import('../demos/wheel.js').then(m => m.default(el, { sound })),
}
// montées toutes ensemble : si elles arrivaient au fil du défilement, elles décaleraient la page
// pendant qu'un lien du menu est en route. Chacune dort tant qu'elle n'est pas à l'écran.
const fonts = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))])
const ready = Promise.allSettled([fonts.then(geants), ...$$('[data-demo]').map(el => loaders[el.dataset.demo](el))])
const goTo = hash => { const el = hash.length > 1 && document.getElementById(hash.slice(1)); if (el) el.scrollIntoView() }
ready.then(() => { route = chemin(parcours, $('#chemin')); if (location.hash) goTo(location.hash) })
addEventListener('resize', () => { geants(); route?.build() })
document.addEventListener('click', async e => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.metaKey || e.ctrlKey) return
  e.preventDefault()
  await ready
  history.pushState(null, '', link.hash)
  goTo(link.hash)
})

/* ===== Les treize autres ===== */
const reste = $('#reste'), choix = $('#choix'), ouvrir = $('#ouvrir'), vue = $('#vue')
const autres = $$('#liste a').map(a => ({ nom: $('b', a).textContent, texte: $('span', a).textContent, lien: a.href }))
const enListe = on => { reste.classList.toggle('en-liste', on); vue.setAttribute('aria-expanded', on); vue.textContent = on ? 'Revenir au tas' : 'Voir la liste'; route?.build() }
vue.addEventListener('click', () => enListe(!reste.classList.contains('en-liste')))
if (calm) enListe(true)
else import('./tas.js').then(m => {
  pile = m.default($('#tas'), autres, {
    onPick: n => { const p = autres[n]; choix.innerHTML = `<b>${p.nom}.</b> ${p.texte}`; ouvrir.hidden = false; ouvrir.href = p.lien; ouvrir.textContent = `Ouvrir ${p.nom}`; sound.click(1.2) },
    onGrab: () => { pris = true; dire('Doucement !', 1500); addEventListener('pointerup', () => { pris = false }, { once: true }) },
    onBump: f => { ressort.vq -= f * 14 },
  })
}).catch(() => enListe(true))

/* ===== Contact ===== */
const discord = $('#discord')
discord.addEventListener('click', async () => {
  const id = discord.dataset.copie
  let ok = true
  try { await navigator.clipboard.writeText(id) } catch { ok = false }
  discord.textContent = ok ? `${id} copié` : `Mon Discord : ${id}`
  $('#statut').textContent = discord.textContent
  if (ok) sound.chime()
  setTimeout(() => { discord.textContent = 'Copier mon Discord' }, 3500)
})

setInterval(() => refresh('heure'), 5000)
document.fonts.ready.then(fit)
requestAnimationFrame(frame)
