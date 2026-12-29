import './idee.css'
import { sound, updateEyes } from '../core.js'
import desk from './desk.js'
import drop from './drop.js'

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
  annee: () => String(new Date().getFullYear()),
}
let section = null, open = false

// largeur de l'île : Osa reste au centre exact, le plus long des deux côtés décide
function fit() {
  const side = Math.max(left.firstElementChild?.offsetWidth || 0, right.firstElementChild?.offsetWidth || 0)
  ile.style.setProperty('--w', `${side * 2 + slot.offsetWidth + 60}px`)
  ile.style.setProperty('--h', `${bar.offsetHeight + nav.scrollHeight}px`)
  follow(700)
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
  follow(700)
}
bar.addEventListener('click', () => toggle())
nav.addEventListener('click', e => { if (e.target.closest('a')) toggle(false) })
addEventListener('pointerdown', e => { if (open && !ile.contains(e.target)) toggle(false) })
addEventListener('keydown', e => { if (e.key === 'Escape' && open) { toggle(false); bar.focus() } })
ile.addEventListener('focusout', e => { if (open && e.relatedTarget && !ile.contains(e.relatedTarget)) toggle(false) })

/* ===== Couleur de la page : celle de la section au milieu de l'écran ===== */
const sections = $$('main > section')
function paint(s) {
  if (s === section) return
  section = s
  const f = s.style.getPropertyValue('--f'), e = s.style.getPropertyValue('--e')
  document.body.style.setProperty('--fond', f)
  document.body.style.setProperty('--encre', e)
  theme.content = f
  left.innerHTML = `<b>${s.dataset.nom}</b>`
  bar.setAttribute('aria-label', `${s.dataset.nom}, ouvrir le menu`)
  $$('a[href^="#"]', nav).forEach(a => a.getAttribute('href') === `#${s.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  right.innerHTML = ''
  widget()
}

/* ===== Osa : de l'accueil à l'encoche, puis de l'encoche au contact ===== */
const osa = $('#osa'), corps = $('.osa-corps'), face = $('.osa-face'), debut = $('[data-place="debut"]'), fin = $('[data-place="fin"]')
const silex = $('#silex'), pano = $('.bande img')
const ERES = ['Pierre', 'Antiquité', 'Moyen Âge', 'Futur']
const look = { x: 0, y: -.5, tx: 0, ty: -.5 }
let pointer = null, raf = 0, until = 0
const ease = t => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a, b, t) => a + (b - a) * t

function frame(now) {
  raf = 0
  const vh = innerHeight, y = scrollY, max = document.documentElement.scrollHeight - vh
  // toutes les lectures d'abord, les écritures ensuite
  const s = slot.getBoundingClientRect(), a = debut.getBoundingClientRect(), b = fin.getBoundingClientRect()
  const sx = silex.getBoundingClientRect(), tops = sections.map(el => el.getBoundingClientRect().top)
  const pw = pano.offsetWidth

  const go = ease(clamp(y / (vh * .72))), back = ease(clamp((y - (max - vh * .7)) / (vh * .7)))
  const home = back > 0 ? b : a, t = back > 0 ? 1 - back : go
  const w = mix(home.width, s.width, t), cx = mix(home.left + home.width / 2, s.left + s.width / 2, t), cy = mix(home.top + home.height / 2, s.top + s.height / 2, t)
  osa.style.transform = `translate(${cx}px, ${cy}px) scale(${w / 400})`
  osa.classList.toggle('grande', t < .25)

  if (pointer) { const d = Math.hypot(pointer.x - cx, pointer.y - cy) || 1, k = Math.min(1, d / 260); look.tx = (pointer.x - cx) / d * k; look.ty = (pointer.y - cy) / d * k }
  else { look.tx = 0; look.ty = t > .5 ? .6 : -.5 }
  look.x += (look.tx - look.x) * .16
  look.y += (look.ty - look.y) * .16
  face.style.transform = `translate(${look.x * 13}%, ${look.y * 11}%)`

  let i = 0
  tops.forEach((top, n) => { if (top < vh * .5) i = n })
  paint(sections[i])

  if (sx.top < vh && sx.bottom > 0) {
    const p = clamp(-sx.top / (sx.height - vh))
    pano.style.transform = `translateX(${-p * (pw - innerWidth)}px)`
    const era = ERES[Math.min(3, Math.floor(p * 4))]
    if (era !== live.ere) { live.ere = era; refresh('ere') }
  }
  if (now < until || Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) > .004) ask()
}
const ask = () => { if (!raf) raf = requestAnimationFrame(frame) }
function follow(ms) { until = performance.now() + ms; ask() }
addEventListener('scroll', ask, { passive: true })
addEventListener('resize', fit)
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { pointer = { x: e.clientX, y: e.clientY }; ask() } }, { passive: true })

// on peut l'embêter
osa.addEventListener('click', () => {
  sound.click(.7)
  osa.classList.add('contente')
  setTimeout(() => osa.classList.remove('contente'), 1100)
  if (!calm) corps.animate([{ transform: 'none' }, { transform: 'scale(1.07,.9)' }, { transform: 'translateY(-9%) scale(.97,1.04)' }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.22,1,.36,1)' })
})

/* ===== Les démos ===== */
const loaders = {
  notch: el => import('../demos/notch.js').then(m => {
    m.default(el, { sound, updateEyes })
    $$('.nd-file', el).forEach(b => { b.textContent = b.dataset.name })
  }),
  desk: el => desk(el, { onDelay: ms => { live.ms = ms; refresh('ms') } }),
  drop: el => drop(el, { sound, button: $('#envoyer'), onProgress: n => { live.pct = n; refresh('pct') } }),
  lock: el => import('../demos/lock.js').then(m => m.default(el, { sound })),
  wheel: el => import('../demos/wheel.js').then(m => m.default(el, { sound })),
}
// montées toutes ensemble : si elles arrivaient au fil du défilement, elles décaleraient la page
// pendant qu'un lien du menu est en route. Chacune dort tant qu'elle n'est pas à l'écran.
const fonts = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))])
const ready = Promise.allSettled([fonts, ...$$('[data-demo]').map(el => loaders[el.dataset.demo](el))])
const goTo = hash => { const el = hash.length > 1 && document.getElementById(hash.slice(1)); if (el) el.scrollIntoView() }
ready.then(() => { if (location.hash) goTo(location.hash); ask() })
document.addEventListener('click', async e => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.metaKey || e.ctrlKey) return
  e.preventDefault()
  await ready
  history.pushState(null, '', link.hash)
  goTo(link.hash)
})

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
ask()
