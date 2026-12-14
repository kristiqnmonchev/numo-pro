(function () {
  document.documentElement.classList.add('js')
  const $ = (s, r = document) => r.querySelector(s)
  const $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // Мобилна навигация
  const burger = $('.burger')
  const nav = $('.nav')
  if (burger && nav) {
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('is-open')
      burger.setAttribute('aria-expanded', open ? 'true' : 'false')
    })
    nav.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') nav.classList.remove('is-open')
    })
  }

  // Табове „За кого работим“
  const tabs = $$('.spec-tab')
  const selectTab = (tab) =>
    tabs.forEach((t) => {
      const on = t === tab
      t.setAttribute('aria-selected', on ? 'true' : 'false')
      t.tabIndex = on ? 0 : -1
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on
    })
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab))
    tab.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
      if (!d) return
      e.preventDefault()
      const next = tabs[(i + d + tabs.length) % tabs.length]
      selectTab(next)
      next.focus()
    })
  })

  // Поява при скрол
  const items = $$('.reveal')
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in')
            io.unobserve(en.target)
          }
        }),
      { rootMargin: '0px 0px -8% 0px' },
    )
    items.forEach((el) => io.observe(el))
  } else {
    items.forEach((el) => el.classList.add('is-in'))
  }

  // Линк към услуга (uslugi.html#danaci) отваря съответния панел
  const openFromHash = () => {
    const el = location.hash && document.getElementById(location.hash.slice(1))
    if (el && el.tagName === 'DETAILS') {
      el.open = true
      el.scrollIntoView({ block: 'start' })
    }
  }
  addEventListener('hashchange', openFromHash)
  openFromHash()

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
      if (calm) {
        num.textContent = to.toLocaleString('bg-BG')
        shown = to
        return
      }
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
      ...Object.values(PRICING.activity)
        .filter((a) => a.surcharge)
        .map((a) => ['Дейност: ' + a.label.toLowerCase(), pct(a.surcharge) + ' върху основната такса']),
      ['ТРЗ и персонал', eur(PRICING.perEmployee) + ' на служител'],
      ...Object.values(PRICING.extras).map((e) => [e.label, '+' + eur(e.price)]),
      ['Годишно приключване', 'една месечна такса, еднократно'],
    ]
    prules.innerHTML = rows.map((r) => `<div><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')
  }

  // Блог: филтър по категория
  $$('[data-blog]').forEach((root) => {
    const chips = $$('.fchip', root)
    chips.forEach((chip) =>
      chip.addEventListener('click', () => {
        chips.forEach((c) => c.classList.toggle('on', c === chip))
        const f = chip.dataset.filter
        $$('.post', root).forEach((p) => p.classList.toggle('hide', f !== 'Всички' && p.dataset.cat !== f))
      }),
    )
  })

  // Контактна форма: отваря имейл клиента с попълненото запитване
  const form = $('[data-contact-form]')
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault()
      const f = new FormData(form)
      const body = [
        'Име: ' + (f.get('name') || ''),
        'Фирма: ' + (f.get('company') || ''),
        'Имейл: ' + (f.get('email') || ''),
        'Телефон: ' + (f.get('phone') || ''),
        'Услуга: ' + (f.get('service') || ''),
        '',
        f.get('message') || '',
      ].join('\n')
      location.href =
        'mailto:' +
        form.dataset.to +
        '?subject=' +
        encodeURIComponent('Запитване от сайта – ' + (f.get('company') || f.get('name') || '')) +
        '&body=' +
        encodeURIComponent(body)
    })
  }
})()
