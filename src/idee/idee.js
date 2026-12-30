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

const ressort = { q: 0, vq: 0 } // écrasement
const saut = { t: 1, d: 0, x: 0, y: 0, w: 0, arc: 0 } // saut en cours : écart avec l'arrivée, durée, hauteur
const base = { x: 0, y: 0 } // sa dernière place, avant saut
const osa = { x: 0, y: 0, w: 28, roll: 0 }, look = { x: 0, y: -.4 }
let pointer = null, pris = false, cle = '', pop = 1, repos = 0, vite = 0, avant = 0, clock = 0, last = 0, tick = 0, ravie = 0, tours = 0
const dits = new Set(['accueil'])
// la plus grande Osa qui tient en entier dans la place, bras levés compris, les pieds posés en bas
const chezElle = r => { const w = Math.min(r.height / 1.06, r.width / 1.42, 1100); return { w, x: r.left + r.width / 2, y: r.bottom - w * .53 } }
const ease = t => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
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
  const vh = innerHeight, vw = root.clientWidth, y = scrollY
  vite += (Math.abs(y - avant) / dt - vite) * .25; avant = y
  // toutes les lectures d'abord, les écritures ensuite
  const s = slot.getBoundingClientRect(), a = debut.getBoundingClientRect(), b = fin.getBoundingClientRect()
  const boxes = sections.map(el => el.getBoundingClientRect())
  let i = 0
  boxes.forEach((r, n) => { if (r.top < vh * .5) i = n })
  const sx = boxes[sections.indexOf(silex)], bx = boxes[sections.indexOf(bureau)], px = boxes[sections.indexOf(parcours)], pw = pano.offsetWidth

  /* sa place dans une section, qu'elle soit à l'écran ou non */
  const place = n => {
    const el = sections[n], cle = el?.id, r = boxes[n]
    if (cle === 'accueil' || cle === 'contact') return { cle, ...chezElle(cle === 'contact' ? b : a), roll: 0 }
    if (cle === 'reste') {
      const p = !el.classList.contains('en-liste') && pile?.osa()
      return p ? { cle, x: r.left + p.x, y: r.top + p.y, w: p.r * 2.04, roll: p.a, libre: true } : null
    }
    if (cle === 'parcours') {
      if (!route) return null
      const p = route.at(clamp(vh * .56 - r.top, route.debut + 1, route.h - 1)), w = vw < 760 ? 58 : 104
      return { cle, x: r.left + p.x, y: r.top + p.y, w, roll: p.l / (w / 2), libre: true }
    }
    const p = poses.get(cle)?.getBoundingClientRect()
    return p?.width ? { cle, x: p.left + p.width / 2, y: p.bottom - p.width * (ROLES[cle].assise ? .45 : .51), w: p.width, roll: 0 } : null
  }

  /* où doit-elle être ? Elle garde sa place tant qu'elle est à l'écran, puis rentre dans l'encoche ;
     elle n'en ressort que pour une place bien visible, et pas pendant un défilement rapide */
  const encoche = { cle: 'encoche', x: s.left + s.width / 2, y: s.top + s.height / 2 - 1, w: 27, roll: 0 }
  const ici = sections.findIndex(el => el.id === cle)
  const p0 = ici >= 0 ? place(ici) : null
  let but = open ? { ...encoche, cle: 'menu' } : null
  if (!but && p0) { const p = p0; if (p.y > p.w * .42 + 30 && p.y < vh + p.w * .62) but = p }
  if (!but && ici < 0 && (!cle || (saut.t >= saut.d && repos > .12 && vite < vh * 2))) {
    for (const n of [i, i + 1, i - 1]) { const p = place(n); if (p && p.y > p.w * .42 + 44 && p.y < vh - p.w * .1) { but = p; break } }
  }
  but ||= encoche
  const role = ROLES[but.cle], dedans = but === encoche || but.cle === 'menu'

  /* elle change d'endroit : un vrai saut si on la voit partir, sinon elle sort la tête à l'arrivée */
  const R = ressort
  if (but.cle !== cle) {
    // la page a pu défiler depuis l'image précédente : on part de là où elle est vraiment
    if (p0) { osa.x += p0.x - base.x; osa.y += p0.y - base.y }
    saut.t = saut.d = saut.x = saut.y = saut.w = saut.arc = 0
    const dx = osa.x - but.x, dy = osa.y - but.y, loin = Math.hypot(dx, dy)
    if (cle && !calm) {
      if (osa.y > vh + osa.w * .45 || osa.y < -osa.w * .45) pop = 0
      else if (loin > 30) {
        Object.assign(saut, { t: 0, d: clamp(.42 + loin / 2400, .45, .85), x: dx, y: dy, w: osa.w - but.w, arc: dedans ? 0 : Math.min(110, loin * .16) })
        R.vq += 2.4
      }
      if (cle === 'encoche' || but === encoche) ile.animate([{ scale: '1' }, { scale: '1.05 1.2' }, { scale: '1' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
    }
    cle = but.cle; repos = 0
    bulle.classList.remove('vue')
    if (role?.mot && !dits.has(cle)) { const la = cle; dits.add(la); setTimeout(() => { if (cle === la) dire(role.mot, 3000) }, 950) }
  }
  base.x = but.x; base.y = but.y
  for (let n = 0; n < 2; n++) { const h = dt / 2; R.vq += (-300 * R.q - 15 * R.vq) * h; R.q += R.vq * h }
  const vol = saut.t < saut.d
  let reste = 0, elan = 0
  if (vol) {
    saut.t = Math.min(saut.d, saut.t + dt)
    const u = saut.t / saut.d
    reste = 1 - ease(u); elan = Math.sin(Math.PI * u)
    if (u === 1) R.vq -= 2.6
  } else repos += dt
  pop = Math.min(1, pop + dt / .38)
  osa.x = but.x + saut.x * reste; osa.y = but.y + saut.y * reste - saut.arc * elan; osa.w = but.w + saut.w * reste
  tours *= Math.exp(-dt * 3.2)
  osa.roll = but.roll + (saut.x > 0 ? -.3 : .3) * elan + tours
  if (ravie > 0) ravie -= dt

  /* regard */
  const mini = clamp((66 - osa.w) / 32), sortie = Math.max(.01, 1 - (1 - pop) ** 2 * (1 - 2.4 * pop))
  let tx, ty
  if (pointer) { const dx = pointer.x - osa.x, dy = pointer.y - osa.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 280); tx = dx / d * k; ty = dy / d * k }
  else { const r = role?.regard || [Math.sin(clock * .7) * .5, dedans ? .5 : -.15]; tx = r[0]; ty = r[1] }
  if (but.libre) { tx *= .4; ty *= .4 }
  look.x += (tx - look.x) * (1 - Math.exp(-dt * 9)); look.y += (ty - look.y) * (1 - Math.exp(-dt * 9))

  /* dessin */
  if (osa3d) {
    if (!dedans || vol || pop < 1 || tick % 2) {
      const out = mini < 1 && role, g = out ? role.geste(clock) : {}
      if (ravie > 0) Object.assign(g, { happy: 1, sleep: 0, wow: 0, manette: g.manette, aL: g.manette ? g.aL : 2.3, aR: g.manette ? g.aR : 2.3 })
      osa3d.render({ membres: 1, ...g, x: osa.x, y: osa.y, w: osa.w * sortie, roll: osa.roll, yaw: look.x * .5, pitch: look.y * .28, eyeX: look.x, eyeY: look.y, squash: clamp(R.q, -.3, .3), mini, walk: but.cle === 'silex' && Math.abs(avance) > .02, tint: section?.style.getPropertyValue('--f') || '#ffb454' }, clock, dt)
    }
  } else {
    dessin.style.transform = `translate(${osa.x}px, ${osa.y}px) rotate(${osa.roll}rad) scale(${osa.w * sortie / 400})`
    face.style.transform = `translate(${look.x * 13}%, ${look.y * 11}%)`
  }
  if (bulle.classList.contains('vue')) {
    const right = osa.x < vw * .56, bw = bulle.offsetWidth
    const bxp = clamp(right ? osa.x + osa.w * .46 : osa.x - osa.w * .46 - bw, 12, vw - bw - 12)
    bulle.style.transform = `translate(${bxp}px, ${Math.max(56, osa.y - osa.w * (osa.w > 200 ? .47 : .52) - (osa.w > 200 ? 0 : 34))}px)`
  }

  /* le reste de la page suit le défilement */
  if (sections[i] === parcours && route) {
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
  setTimeout(() => { if (cle === 'accueil') dire(ROLES.accueil.mot, 3400) }, 1100)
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
