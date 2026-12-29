// Démo OsaDrop : la photo est découpée, chaque morceau part de l'ordinateur et se range sur le téléphone.
const COLS = 10, ROWS = 6, PHOTO = '/media/bureau/clavio.webp', CODE = 'K7P2QX'
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = ms => new Promise(r => setTimeout(r, ms))

export default function drop(root, { button, onProgress = () => {}, sound }) {
  const cells = Array.from({ length: COLS * ROWS }, (_, i) =>
    `<i style="background-position:${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%"></i>`).join('')
  root.innerHTML = `
    <div class="dp">
      <div class="dp-mac"><div class="dp-photo plein">${cells}</div><span class="dp-code">${CODE}</span></div>
      <div class="dp-tel"><span class="dp-code" aria-hidden="true">${[...CODE].map(() => '<b></b>').join('')}</span><div class="dp-photo">${cells}</div><span class="dp-etat" role="status">En attente du code</span></div>
    </div>`
  const stage = root.querySelector('.dp')
  stage.style.setProperty('--photo', `url(${PHOTO})`)
  const from = [...root.querySelectorAll('.dp-mac i')], to = [...root.querySelectorAll('.dp-tel i')]
  const digits = [...root.querySelectorAll('.dp-tel .dp-code b')], state = root.querySelector('.dp-etat')
  let busy = false

  async function send(quiet) {
    if (busy) return
    busy = true
    button.disabled = true
    to.forEach(t => t.classList.remove('la'))
    digits.forEach(d => { d.textContent = '' })
    onProgress(0)
    state.textContent = 'Saisie du code'
    for (const [i, d] of digits.entries()) { d.textContent = CODE[i]; if (!quiet) sound.blip(900 + i * 90); await wait(calm ? 0 : 95) }
    state.textContent = 'Réception'
    await wait(calm ? 0 : 260)
    let done = 0
    // les morceaux partent dans le désordre, comme sur un vrai réseau
    const order = from.map((_, i) => i).sort((a, b) => (a % COLS - b % COLS) * -1 + (Math.random() - .5) * 5)
    await Promise.all(order.map(async (i, n) => {
      if (!calm) {
        await wait(n * 34)
        const s = stage.getBoundingClientRect(), a = from[i].getBoundingClientRect(), b = to[i].getBoundingClientRect()
        const p = from[i].cloneNode()
        p.className = 'dp-vol'
        p.style.cssText += `;left:${a.left - s.left}px;top:${a.top - s.top}px;width:${a.width}px;height:${a.height}px`
        stage.append(p)
        const dx = b.left - a.left, dy = b.top - a.top, k = b.width / a.width, lift = -40 - Math.random() * 90
        await p.animate([
          { transform: 'none', easing: 'cubic-bezier(.3,0,.6,1)' },
          { transform: `translate(${dx * .5}px, ${dy * .5 + lift}px) rotate(${(Math.random() - .5) * 50}deg) scale(${(1 + k) / 2})`, easing: 'cubic-bezier(.2,.5,.3,1)' },
          { transform: `translate(${dx}px, ${dy}px) scale(${k})` },
        ], { duration: 780, fill: 'forwards' }).finished.catch(() => {})
        p.remove()
      }
      to[i].classList.add('la')
      onProgress(Math.round(++done / to.length * 100))
    }))
    state.textContent = 'Photo reçue'
    if (!quiet) sound.chime()
    button.textContent = 'Renvoyer la photo'
    button.disabled = false
    busy = false
  }
  button.addEventListener('click', () => send(false))
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); send(true) } }, { threshold: .6 }).observe(stage)
}
