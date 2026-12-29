// Le parcours : une ligne qui descend d'une année à l'autre, avec Osa qui roule à la pointe.
export default function chemin(section, svg) {
  const back = svg.querySelector('.trace'), front = svg.querySelector('.fait'), items = [...section.querySelectorAll('li')]
  let len = 0, H = 0, thick = 0, y0 = 0, ys = []
  function build() {
    const W = section.clientWidth, r = section.getBoundingClientRect()
    H = section.clientHeight
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    const small = W < 760
    thick = small ? 12 : 20
    const pts = [[W / 2, 0]]
    ys = []
    items.forEach((li, i) => {
      const b = li.getBoundingClientRect(), y = b.top - r.top + b.height / 2
      ys.push(y)
      if (small) pts.push([36 + (i % 2 ? 14 : -4), y])
      else pts.push([W * (i % 2 ? .41 : .59), y])
    })
    // sur téléphone, la ligne part sous le titre pour ne pas le barrer
    if (small) { const t = section.querySelector('h2').getBoundingClientRect(); pts[0] = [36, t.bottom - r.top + 40] }
    y0 = pts[0][1]
    pts.push([W / 2, H])
    const d = pts.map(([x, y], i) => { if (!i) return `M${x},${y}`; const [px, py] = pts[i - 1], m = (y - py) / 2; return `C${px},${py + m} ${x},${y - m} ${x},${y}` }).join('')
    for (const p of [back, front]) { p.setAttribute('d', d); p.style.strokeWidth = thick }
    len = front.getTotalLength(); front.style.strokeDasharray = `${len} ${len}`
  }
  build()
  // la ligne descend toujours : on retrouve sa longueur à partir de la hauteur voulue
  function at(y) {
    let a = 0, b = len
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; front.getPointAtLength(m).y < y ? a = m : b = m }
    front.style.strokeDashoffset = len - a
    const p = front.getPointAtLength(a)
    return { x: p.x, y: p.y, l: a }
  }
  return { build, at, get h() { return H }, get debut() { return y0 }, get ys() { return ys } }
}
