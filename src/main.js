import Lenis from 'lenis'

import { i18n, onLocaleChange, setLocale, t } from './i18n.js'

document.documentElement.classList.add('js')

const menuBtn = document.querySelector('.menu-btn')
const nav = document.querySelector('#site-nav')
const header = document.querySelector('.site-header')
const mobileQuery = window.matchMedia('(max-width: 799px)')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function renderHighlights(text, highlights) {
  let result = text
  for (const [key, value] of Object.entries(highlights)) {
    result = result.replace(`{${key}}`, `<span class="mark">${value}</span>`)
  }
  return result
}

function updateMenuLabel() {
  const open = menuBtn.getAttribute('aria-expanded') === 'true'
  menuBtn.setAttribute('aria-label', t(open ? 'nav.close' : 'nav.menu'))
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n)
  })

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const highlights = el.dataset.highlights ? t(el.dataset.highlights) : {}
    el.innerHTML = renderHighlights(t(el.dataset.i18nHtml), highlights)
  })

  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    el.alt = t(el.dataset.i18nAlt)
  })

  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAria))
  })

  document.querySelectorAll('[data-set-lang]').forEach((button) => {
    const active = button.dataset.setLang === i18n.locale
    button.classList.toggle('is-active', active)
    button.setAttribute('aria-pressed', String(active))
  })

  document.title = t('meta.title')
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'))
  updateMenuLabel()
}

function setMenu(open) {
  nav.classList.toggle('is-open', open)
  menuBtn.setAttribute('aria-expanded', String(open))
  document.body.classList.toggle('menu-open', open)
  syncNavInert()
  updateMenuLabel()
  if (open) {
    lenis?.stop()
    nav.querySelector('a')?.focus()
  } else {
    lenis?.start()
  }
}

function syncNavInert() {
  const closedOnMobile = mobileQuery.matches && !nav.classList.contains('is-open')
  nav.toggleAttribute('inert', closedOnMobile)
}

const methodSteps = document.querySelector('.steps')
const methodItems = methodSteps ? [...methodSteps.querySelectorAll('.step')] : []
const methodWide = window.matchMedia('(min-width: 960px)')
let methodValue = 0
let methodGoal = 0
let methodFrame = 0
let methodReady = false
let methodPlayed = false
let methodObserver = null

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2
}

function fromProgress(progress) {
  const last = methodItems.length - 1
  if (last < 1) return methodItems.map(() => 1)
  return methodItems.map((_, index) => (
    index >= last ? 0 : clamp((progress - index / last) * last, 0, 1)
  ))
}

function readMobileProgress() {
  const last = methodItems.length - 1
  const trigger = window.innerHeight * 0.64
  for (let index = 0; index < last; index += 1) {
    const dot = methodItems[index].querySelector('.step-dot')
    const next = methodItems[index + 1].querySelector('.step-dot')
    const y = dot.getBoundingClientRect().top + dot.offsetHeight / 2
    const nextY = next.getBoundingClientRect().top + next.offsetHeight / 2
    const seg = clamp((trigger - y) / Math.max(1, nextY - y), 0, 1)
    if (seg < 0.999) return (index + seg) / last
  }
  return 1
}

function paintMethod(progress) {
  const segs = fromProgress(progress)
  const last = methodItems.length - 1
  const complete = progress >= 0.985
  methodItems.forEach((step, index) => {
    const seg = index >= last ? 0 : segs[index]
    step.style.setProperty('--seg', seg.toFixed(4))
    const reached = index === 0 ? progress > 0.02 : segs[index - 1] >= 0.9
    step.classList.toggle('is-on', reached)
    step.classList.toggle('is-current', !complete && index < last && seg > 0.02 && seg < 0.985)
  })
  methodSteps.classList.toggle('is-complete', complete)
}

function tickMethod() {
  const diff = methodGoal - methodValue
  if (Math.abs(diff) < 0.003) methodValue = methodGoal
  else methodValue += Math.sign(diff) * Math.min(Math.abs(diff), 0.02)
  paintMethod(methodValue)
  methodFrame = methodValue === methodGoal ? 0 : requestAnimationFrame(tickMethod)
}

function playMethod() {
  if (methodPlayed || !methodWide.matches) return
  methodPlayed = true
  methodObserver?.disconnect()
  const start = performance.now()
  const duration = 2600
  const frame = (now) => {
    if (!methodWide.matches) {
      methodPlayed = false
      return
    }
    const t = clamp((now - start) / duration, 0, 1)
    paintMethod(easeInOut(t))
    if (t < 1) requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}

function armMethod() {
  if (!methodSteps || reduceMotion || !methodWide.matches || methodPlayed) return
  const rect = methodSteps.getBoundingClientRect()
  const visible = rect.top < window.innerHeight * 0.82 && rect.bottom > 64
  if (visible) {
    playMethod()
    return
  }
  if (!methodObserver) {
    methodObserver = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) playMethod()
    }, { threshold: 0.3, rootMargin: '0px 0px -8% 0px' })
    methodObserver.observe(methodSteps)
  }
}

function syncMethod() {
  if (!methodSteps || reduceMotion || methodWide.matches) return
  methodGoal = readMobileProgress()
  if (!methodReady) {
    methodValue = methodGoal
    paintMethod(methodValue)
    methodReady = true
    return
  }
  if (!methodFrame) methodFrame = requestAnimationFrame(tickMethod)
}

let lenis = null

if (!reduceMotion) {
  lenis = new Lenis({
    lerp: 0.12,
    smoothWheel: true,
  })

  lenis.on('scroll', ({ scroll }) => {
    header.classList.toggle('is-scrolled', scroll > 8)
    spy(scroll)
    syncMethod()
  })

  const raf = (time) => {
    lenis.raf(time)
    requestAnimationFrame(raf)
  }
  requestAnimationFrame(raf)
} else {
  window.addEventListener('scroll', () => {
    header.classList.toggle('is-scrolled', window.scrollY > 8)
    spy(window.scrollY)
    syncMethod()
  }, { passive: true })
}

const sections = [...document.querySelectorAll('main section[id]')]
const navLinks = [...nav.querySelectorAll('a')]

function spy(scroll) {
  let current = ''
  for (const section of sections) {
    if (section.offsetTop - 140 <= scroll) current = section.id
  }
  navLinks.forEach((link) => {
    const active = link.getAttribute('href') === `#${current}`
    link.classList.toggle('is-active', active)
    if (active) link.setAttribute('aria-current', 'true')
    else link.removeAttribute('aria-current')
  })
}

document.addEventListener('click', (event) => {
  const langButton = event.target.closest('[data-set-lang]')
  if (langButton) {
    setLocale(langButton.dataset.setLang)
    return
  }

  if (event.target.closest('.menu-btn')) {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true')
    return
  }

  const link = event.target.closest('a[href^="#"]')
  if (!link) return
  const id = link.getAttribute('href')
  event.preventDefault()
  if (nav.classList.contains('is-open')) setMenu(false)

  if (id === '#top') {
    if (lenis) lenis.scrollTo(0)
    else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' })
    return
  }

  const target = document.querySelector(id)
  if (!target) return
  if (lenis) lenis.scrollTo(target, { offset: -72 })
  else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false)
    menuBtn.focus()
  }
})

mobileQuery.addEventListener('change', () => {
  if (!mobileQuery.matches) setMenu(false)
  syncNavInert()
})

const rises = document.querySelectorAll('.rise')
if (reduceMotion) {
  rises.forEach((node) => node.classList.add('is-in'))
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        io.unobserve(entry.target)
      })
    },
    { threshold: 0.18, rootMargin: '0px 0px -8% 0px' },
  )
  rises.forEach((node) => io.observe(node))
  requestAnimationFrame(() => {
    document.querySelectorAll('.hero .rise').forEach((node) => node.classList.add('is-in'))
  })
}

document.querySelector('#year').textContent = String(new Date().getFullYear())

const marquee = document.querySelector('.marquee')
const marqueeTrack = marquee?.querySelector('.marquee-track')

function fillMarquee() {
  const source = marqueeTrack?.querySelector('.marquee-group')
  if (!source) return

  const width = source.getBoundingClientRect().width
  if (width < 1) return

  const viewport = marquee.clientWidth
  let copies = 1
  while (width * copies < viewport + width) copies += 1

  const key = `${Math.round(width)}:${copies}`
  if (marqueeTrack.dataset.marqueeKey === key) return
  marqueeTrack.dataset.marqueeKey = key

  marqueeTrack.querySelectorAll('.marquee-group:not(:first-child)').forEach((node) => node.remove())
  for (let i = 1; i < copies; i += 1) {
    const clone = source.cloneNode(true)
    clone.setAttribute('aria-hidden', 'true')
    marqueeTrack.appendChild(clone)
  }

  marqueeTrack.style.setProperty('--marquee-shift', `${width}px`)
  marqueeTrack.style.setProperty('--marquee-duration', `${Math.max(16, width / 42)}s`)
}

function refreshCopy() {
  applyTranslations()
  fillMarquee()
}

function mountBinaryField() {
  const field = document.querySelector('.binary-bg')
  if (!field) return

  const line = 18

  function build() {
    const cols = Math.max(8, Math.ceil(window.innerWidth / 52))
    const rows = Math.ceil(window.innerHeight / line) + 8
    const fragment = document.createDocumentFragment()

    for (let i = 0; i < cols; i += 1) {
      const col = document.createElement('span')
      col.className = 'binary-col'
      let bits = ''
      for (let r = 0; r < rows; r += 1) bits += `${Math.random() < 0.5 ? '0' : '1'}\n`
      col.textContent = bits + bits
      const duration = 16 + Math.random() * 38
      col.style.setProperty('--dur', `${duration.toFixed(1)}s`)
      col.style.setProperty('--delay', `${(-Math.random() * duration).toFixed(2)}s`)
      col.style.opacity = (0.55 + Math.random() * 0.45).toFixed(2)
      if (Math.random() < 0.1) col.style.color = 'rgba(225, 6, 0, 0.28)'
      fragment.appendChild(col)
    }

    field.replaceChildren(fragment)
  }

  build()
  let timer = 0
  window.addEventListener('resize', () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(build, 160)
  })
}

refreshCopy()
onLocaleChange(refreshCopy)
document.fonts?.ready.then(fillMarquee)
if (marquee) new ResizeObserver(fillMarquee).observe(marquee)
mountBinaryField()
syncNavInert()
spy(window.scrollY)
if (reduceMotion) {
  methodItems.forEach((step) => {
    step.style.setProperty('--seg', '1')
    step.classList.add('is-on')
  })
} else {
  armMethod()
  syncMethod()
  const onMethodLayout = () => {
    if (methodWide.matches) {
      if (methodPlayed) paintMethod(1)
      else armMethod()
    } else {
      methodReady = false
      syncMethod()
    }
  }
  window.addEventListener('resize', onMethodLayout, { passive: true })
  methodWide.addEventListener('change', onMethodLayout)
}
