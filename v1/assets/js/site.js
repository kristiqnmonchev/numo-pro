const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Хедър и мобилно меню
const header = $('.header')
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8)
window.addEventListener('scroll', onScroll, { passive: true })
onScroll()
const toggle = $('.nav-toggle')
const nav = $('.nav')
if (toggle && nav) {
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', String(nav.classList.toggle('open')))
  })
}

// Поява при скрол (без JS всичко е видимо)
const items = $$('.reveal')
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add('in')
          io.unobserve(e.target)
        }
      }
    },
    { rootMargin: '0px 0px -40px 0px' },
  )
  items.forEach((el) => io.observe(el))
} else {
  items.forEach((el) => el.classList.add('in'))
}

// Сменяща се дума в заглавието
const rot = $('.rot')
if (rot && !calm) {
  const words = rot.dataset.words.split('|')
  const span = $('span', rot)
  let i = 0
  setInterval(() => {
    rot.classList.add('out')
    setTimeout(() => {
      i = (i + 1) % words.length
      const from = rot.offsetWidth
      rot.style.width = 'auto'
      span.textContent = words[i]
      const to = rot.offsetWidth
      rot.style.width = from + 'px'
      rot.classList.remove('out')
      rot.classList.add('pre')
      rot.offsetWidth // принудително преизчисляване
      rot.classList.remove('pre')
      rot.style.width = to + 'px'
    }, 380)
  }, 2600)
}

// Карусел: стрелки, влачене с мишка, лента за напредък
$$('[data-carousel]').forEach((root) => {
  const track = $('.car-track', root)
  const [prev, next] = $$('.car-ctrl .round-btn', root)
  const bar = $('.car-bar i', root)
  const step = () => $('.scard', track).offsetWidth + 18
  const update = () => {
    const max = track.scrollWidth - track.clientWidth
    const seen = track.clientWidth / track.scrollWidth
    bar.style.width = Math.min(100, (seen + (1 - seen) * (max ? track.scrollLeft / max : 1)) * 100) + '%'
    prev.disabled = track.scrollLeft < 4
    next.disabled = track.scrollLeft > max - 4
  }
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }))
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }))
  track.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  update()

  let startX = 0
  let startLeft = 0
  let down = false
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return
    down = true
    startX = e.clientX
    startLeft = track.scrollLeft
  })
  window.addEventListener('pointermove', (e) => {
    if (!down) return
    const dx = e.clientX - startX
    if (Math.abs(dx) > 4) track.classList.add('drag')
    track.scrollLeft = startLeft - dx
  })
  window.addEventListener('pointerup', () => {
    if (!down) return
    down = false
    if (track.classList.contains('drag')) {
      track.classList.remove('drag')
      const i = Math.round(track.scrollLeft / step())
      track.scrollTo({ left: i * step(), behavior: 'smooth' })
    }
  })
})

// ── Ценови модел ─────────────────────────────────────────────
// Всички стойности са в евро без ДДС. Променят се само тук:
// калкулаторът и таблицата на страница „Цени“ се обновяват сами.
const PRICING = {
  // Основна месечна такса според броя документи (до N включително)
  tiers: [
    { upTo: 0, price: 40, label: 'Без дейност' },
    { upTo: 20, price: 80 },
    { upTo: 50, price: 130 },
    { upTo: 100, price: 190 },
    { upTo: 200, price: 290 },
    { upTo: 300, price: 380 },
    { upTo: 400, price: 460 },
  ],
  vatSurcharge: 0.3, // надбавка върху основната такса при регистрация по ДДС
  activity: {
    services: { label: 'Услуги', surcharge: 0 },
    trade: { label: 'Търговия', surcharge: 0.15 },
    production: { label: 'Производство', surcharge: 0.3 },
  },
  perEmployee: 12, // на служител на месец
  extras: {
    foreign: { label: 'Сделки с чужбина', price: 40 },
    stock: { label: 'Фактуриране и склад', price: 20 },
    report: { label: 'Месечен управленски отчет', price: 50 },
  },
  maxDocs: 400, // над тези стойности цената е „от“ и се договаря индивидуално
  maxStaff: 30,
}
const round5 = (n) => Math.round(n / 5) * 5
const eur = (n) => n.toLocaleString('bg-BG') + ' €'

function quote({ docs, staff, vat, act, extras }) {
  const tier = PRICING.tiers.find((t) => docs <= t.upTo) || PRICING.tiers[PRICING.tiers.length - 1]
  const lines = [['Основна такса (' + (tier.label ? tier.label.toLowerCase() : 'до ' + tier.upTo + ' документа') + ')', tier.price]]
  if (vat) lines.push(['Регистрация по ДДС', round5(tier.price * PRICING.vatSurcharge)])
  const a = PRICING.activity[act]
  if (a.surcharge) lines.push(['Дейност: ' + a.label.toLowerCase(), round5(tier.price * a.surcharge)])
  if (staff) lines.push(['ТРЗ: ' + staff + ' × ' + PRICING.perEmployee + ' €', staff * PRICING.perEmployee])
  for (const k of extras) lines.push([PRICING.extras[k].label, PRICING.extras[k].price])
  return {
    lines,
    total: lines.reduce((s, l) => s + l[1], 0),
    open: docs >= PRICING.maxDocs || staff >= PRICING.maxStaff,
  }
}

$$('[data-calc]').forEach((root) => {
  const docs = $('input[id$="docs"]', root)
  const staff = $('input[id$="staff"]', root)
  const outs = $$('output', root)
  const state = { vat: true, act: 'services' }
  const num = $('.price-num', root)
  let shown = 0
  let raf = 0
  const paint = (el) => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min)) * 100 + '%')
  const tween = (to) => {
    cancelAnimationFrame(raf)
    if (calm) return (num.textContent = to.toLocaleString('bg-BG')), (shown = to)
    const from = shown
    const t0 = performance.now()
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 350)
      shown = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))
      num.textContent = shown.toLocaleString('bg-BG')
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  }
  const render = () => {
    const d = +docs.value
    const s = +staff.value
    paint(docs)
    paint(staff)
    outs[0].textContent = d >= PRICING.maxDocs ? d + '+' : d
    outs[1].textContent = s >= PRICING.maxStaff ? s + '+' : s
    const extras = $$('.opt input:checked', root).map((i) => i.value)
    const q = quote({ docs: d, staff: s, vat: state.vat, act: state.act, extras })
    $('.price-from', root).textContent = q.open ? 'от' : ''
    tween(q.total)
    root.dataset.total = q.total
    $('.breakdown', root).innerHTML = q.lines.map((l) => `<div><span>${l[0]}</span><b>${eur(l[1])}</b></div>`).join('')
    $('.calc-annual', root).textContent = q.open
      ? 'При този обем изготвяме индивидуална оферта.'
      : 'Годишно приключване: ' + eur(q.total) + ' еднократно (в размер на една месечна такса).'
  }
  $$('.seg', root).forEach((seg) =>
    $$('button', seg).forEach((b) =>
      b.addEventListener('click', () => {
        $$('button', seg).forEach((x) => x.classList.toggle('on', x === b))
        state[seg.dataset.name] = seg.dataset.name === 'vat' ? b.dataset.v === '1' : b.dataset.v
        render()
      }),
    ),
  )
  root.addEventListener('input', render)
  render()
})

// Таблица и правила на страница „Цени“ – от същия модел
const ptable = $('[data-price-table] tbody')
if (ptable) {
  let prev = null
  ptable.innerHTML =
    PRICING.tiers
      .map((t) => {
        const label = t.label || (prev === null || prev === 0 ? 'до ' + t.upTo : prev + 1 + ' – ' + t.upTo)
        prev = t.upTo
        return `<tr><td>${label}</td><td>${eur(t.price)}</td></tr>`
      })
      .join('') + `<tr><td>над ${PRICING.maxDocs}</td><td>индивидуална оферта</td></tr>`
}
const prules = $('[data-price-rules]')
if (prules) {
  const pct = (n) => '+' + Math.round(n * 100) + '%'
  const rows = [
    ['Регистрация по ДДС', pct(PRICING.vatSurcharge) + ' върху основната такса'],
    ...Object.values(PRICING.activity).filter((a) => a.surcharge).map((a) => ['Дейност: ' + a.label.toLowerCase(), pct(a.surcharge) + ' върху основната такса']),
    ['ТРЗ и персонал', eur(PRICING.perEmployee) + ' на служител'],
    ...Object.values(PRICING.extras).map((e) => [e.label, '+' + eur(e.price)]),
    ['Годишно приключване', 'една месечна такса, еднократно'],
  ]
  prules.innerHTML = rows.map((r) => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')
}

// Табове с автоматично превъртане
$$('[data-tabs]').forEach((root) => {
  const tabs = $$('.tab', root)
  const panels = $$('.panel', root)
  let i = 0
  let timer = null
  let manual = false
  const show = (n) => {
    i = (n + tabs.length) % tabs.length
    tabs.forEach((t, k) => {
      t.classList.toggle('on', k === i)
      t.setAttribute('aria-selected', String(k === i))
    })
    panels.forEach((p, k) => p.classList.toggle('on', k === i))
  }
  const stop = () => {
    clearInterval(timer)
    timer = null
    root.classList.remove('auto')
  }
  const play = () => {
    if (calm || timer) return
    root.classList.add('auto')
    timer = setInterval(() => show(i + 1), 7000)
  }
  tabs.forEach((t, k) =>
    t.addEventListener('click', () => {
      manual = true
      stop()
      show(k)
    }),
  )
  // Върти се само докато секцията е на екрана и не е избран таб на ръка
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => (e.isIntersecting && !manual ? play() : stop()), { threshold: 0.3 }).observe(root)
  }
})

// Слайдер с принципи
$$('[data-pslider]').forEach((root) => {
  const slides = $$('.pslide', root)
  const [prev, next] = $$('.round-btn', root)
  const now = $('.pcount b', root)
  let i = 0
  const show = (n) => {
    i = (n + slides.length) % slides.length
    slides.forEach((s, k) => s.classList.toggle('on', k === i))
    root.dataset.i = i
    now.textContent = '0' + (i + 1)
  }
  prev.addEventListener('click', () => show(i - 1))
  next.addEventListener('click', () => show(i + 1))
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(i - 1)
    if (e.key === 'ArrowRight') show(i + 1)
  })
  let x0 = null
  root.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true })
  root.addEventListener('touchend', (e) => {
    if (x0 === null) return
    const dx = e.changedTouches[0].clientX - x0
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1))
    x0 = null
  })
  show(0)
})

// Блог: филтър по категория
$$('[data-blog]').forEach((root) => {
  const chips = $$('.fchip', root)
  const grid = $('.posts', root)
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      const f = chip.dataset.filter
      chips.forEach((c) => c.classList.toggle('on', c === chip))
      grid.classList.toggle('filtered', f !== 'Всички')
      $$('.post', grid).forEach((p) => {
        p.classList.toggle('hide', f !== 'Всички' && p.dataset.cat !== f)
        p.classList.add('in')
      })
    }),
  )
})

// Форма за контакт: засега само потвърждение на екрана
const form = $('.form')
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault()
    form.classList.add('sent')
    $('.form-ok', form).scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}
