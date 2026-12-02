import Lenis from 'lenis'

import { i18n, onLocaleChange, setLocale, t } from './i18n.js'

document.documentElement.classList.add('js')

const menuBtn = document.querySelector('.menu-btn')
const nav = document.querySelector('#site-nav')
const header = document.querySelector('.site-header')
const mobileQuery = window.matchMedia('(max-width: 799px)')
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const intro = document.querySelector('#intro')
const INTRO_WORDS = ['Get', 'What', 'Your', 'Need']
const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)'
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)'

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function buildIntro(phrase) {
  const parts = { words: [], keep: [], drop: [], initials: [], gaps: [] }
  INTRO_WORDS.forEach((word, w) => {
    if (w > 0) {
      const gap = document.createElement('span')
      gap.className = 'intro-gap'
      phrase.append(gap)
      parts.gaps.push(gap)
    }
    const wordEl = document.createElement('span')
    wordEl.className = 'intro-word'
    const inner = document.createElement('span')
    inner.className = 'intro-word-inner'
    ;[...word].forEach((letter, i) => {
      const char = document.createElement('span')
      char.className = 'intro-char'
      if (i === 0) {
        const up = document.createElement('span')
        up.className = 'intro-up'
        up.textContent = letter
        const low = document.createElement('span')
        low.className = 'intro-low'
        low.textContent = letter.toLowerCase()
        char.append(up, low)
        parts.initials.push(char)
      } else {
        char.textContent = letter
      }
      ;(w === 0 || i === 0 ? parts.keep : parts.drop).push(char)
      inner.append(char)
    })
    wordEl.append(inner)
    phrase.append(wordEl)
    parts.words.push(wordEl)
  })
  return parts
}

async function playIntro() {
  if (!intro || reduceMotion || !intro.animate) {
    document.body.classList.remove('is-intro')
    intro?.remove()
    return
  }

  const phrase = intro.querySelector('.intro-phrase')
  const bg = intro.querySelector('.intro-bg')
  const brand = document.querySelector('.brand span')
  const { words, keep, drop, initials, gaps } = buildIntro(phrase)
  const css = getComputedStyle(document.documentElement)
  const ink = css.getPropertyValue('--ink').trim()
  const accent = css.getPropertyValue('--accent').trim()
  const muted = css.getPropertyValue('--muted').trim()

  let rate = 1
  const running = new Set()
  const play = (el, frames, options) => {
    const anim = el.animate(frames, { fill: 'both', ...options })
    anim.playbackRate = rate
    running.add(anim)
    anim.finished.finally(() => running.delete(anim)).catch(() => {})
    return anim
  }
  const hold = (ms) => play(intro, [], { duration: ms }).finished

  const skip = () => {
    rate = 7
    running.forEach((anim) => anim.updatePlaybackRate(rate))
  }
  const onKey = (event) => {
    if (['Escape', 'Enter', ' '].includes(event.key)) skip()
  }
  intro.addEventListener('click', skip)
  window.addEventListener('keydown', onKey)
  lenis?.stop()

  await Promise.race([
    document.fonts?.load(`400 1em ${css.getPropertyValue('--serif')}`) ?? Promise.resolve(),
    wait(1500),
  ]).catch(() => {})

  const inners = words.map((word) => word.firstElementChild)
  const reveal = inners.map((inner, i) => play(inner, [
    { transform: 'translateY(110%)' },
    { transform: 'translateY(0)' },
  ], { duration: 1000, delay: 120 + i * 110, easing: EASE_OUT }))
  await reveal.at(-1).finished
  words.forEach((word) => { word.style.overflow = 'visible' })
  await hold(260)

  keep.forEach((char, i) => {
    play(char, [{ color: ink }, { color: accent }], { duration: 480, delay: i * 45, easing: 'ease-out' })
  })
  drop.forEach((char, i) => {
    play(char, [{ color: ink }, { color: muted, opacity: 0.32 }], { duration: 480, delay: i * 25, easing: 'ease-out' })
  })
  await hold(780)

  const dropWidths = drop.map((char) => char.getBoundingClientRect().width)
  const gapWidths = gaps.map((gap) => gap.getBoundingClientRect().width)
  const collapse = drop.map((char, i) => play(char, [
    { width: `${dropWidths[i]}px`, color: muted, opacity: 0.32, filter: 'blur(0px)', transform: 'translateY(0)' },
    { width: '0px', color: muted, opacity: 0, filter: 'blur(8px)', transform: 'translateY(0.18em)' },
  ], { duration: 820, delay: (i % 3) * 40, easing: EASE_IN_OUT }))
  gaps.forEach((gap, i) => {
    const timing = i === 0 ? { duration: 520, delay: 360 } : { duration: 820, delay: 60 }
    play(gap, [{ width: `${gapWidths[i]}px` }, { width: '0px' }], { ...timing, easing: EASE_IN_OUT })
  })
  await hold(560)

  initials.forEach((char, i) => {
    const up = char.querySelector('.intro-up')
    const low = char.querySelector('.intro-low')
    const upWidth = up.getBoundingClientRect().width
    const lowWidth = low.getBoundingClientRect().width
    const opts = { duration: 620, delay: i * 50, easing: EASE_IN_OUT }
    play(char, [{ width: `${upWidth}px` }, { width: `${lowWidth}px` }], opts)
    play(up, [
      { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
      { opacity: 0, transform: 'translateY(-0.14em)', filter: 'blur(4px)' },
    ], opts)
    play(low, [
      { opacity: 0, transform: 'translateY(0.14em)', filter: 'blur(4px)' },
      { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' },
    ], opts)
  })
  await Promise.all(collapse.map((anim) => anim.finished))
  await hold(420)

  keep.forEach((char, i) => {
    play(char, [{ color: accent }, { color: ink }], { duration: 520, delay: i * 35, easing: 'ease-out' })
  })
  await hold(560)

  const from = phrase.getBoundingClientRect()
  const to = brand?.getBoundingClientRect()
  const flight = to && to.width > 0
    ? (() => {
        const scale = to.width / from.width
        const dx = to.left - from.left
        const dy = to.top + to.height / 2 - (from.top + (from.height / 2) * scale)
        return play(phrase, [
          { transform: 'translate(0, 0) scale(1)' },
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})` },
        ], { duration: 1050, easing: 'cubic-bezier(0.76, 0, 0.24, 1)' })
      })()
    : play(phrase, [{ opacity: 1 }, { opacity: 0 }], { duration: 500 })

  play(bg, [{ opacity: 1 }, { opacity: 0 }], { duration: 760, delay: 260, easing: 'ease-in-out' })
  document.body.classList.add('is-intro-out')
  document.body.classList.remove('is-intro')
  window.setTimeout(revealHero, 320 / rate)

  await flight.finished
  intro.removeEventListener('click', skip)
  window.removeEventListener('keydown', onKey)
  document.body.classList.remove('is-intro-out')
  intro.remove()
  lenis?.start()
}

function revealHero() {
  document.querySelectorAll('.hero .rise').forEach((node) => node.classList.add('is-in'))
}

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
  rises.forEach((node) => {
    if (!node.closest('.hero')) io.observe(node)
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

playIntro().then(() => {
  if (!reduceMotion) revealHero()
  if (reduceMotion) {
    methodItems.forEach((step) => {
      step.style.setProperty('--seg', '1')
      step.classList.add('is-on')
    })
    return
  }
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
})
