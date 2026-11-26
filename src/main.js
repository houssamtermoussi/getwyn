import './assets/main.css'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

import { i18n, onLocaleChange, setLocale, t } from './i18n.js'

gsap.registerPlugin(ScrollTrigger)

const SERVICE_ICONS = [
  '<svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" /></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>',
]

const PROJECT_IMAGES = [
  '/projects/medicale.png',
  '/projects/clinice.png',
  '/projects/notary.png',
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2015&auto=format&fit=crop',
  '/projects/optical.png',
  '/projects/oreille.png',
  '/projects/expertise.png',
  '/projects/commerce.png',
  'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?q=80&w=2070&auto=format&fit=crop',
]

function renderHighlights(text, highlights) {
  let result = text
  for (const [key, value] of Object.entries(highlights)) {
    result = result.replace(`{${key}}`, `<span class="text-accent font-semibold">${value}</span>`)
  }
  return result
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

  document.querySelectorAll('[data-lang]').forEach((el) => {
    const active = el.dataset.lang === i18n.locale
    el.classList.toggle('text-accent', active)
    el.classList.toggle('text-secondary', !active)
  })
}

function renderServices() {
  const grid = document.querySelector('#services-grid')
  SERVICE_ICONS.forEach((icon, index) => {
    const card = document.createElement('div')
    card.className =
      'service-card group bg-surface/80 backdrop-blur-md p-10 rounded-2xl border border-white/5 hover:border-accent/50 transition-all duration-500 hover:-translate-y-4 hover:shadow-[0_0_40px_rgba(239,68,68,0.15)] relative overflow-hidden flex flex-col'
    card.innerHTML = `
      <div class="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
      <div class="text-accent mb-6">${icon}</div>
      <h3 class="text-2xl font-semibold mb-4 text-white group-hover:text-accent transition-colors duration-300" data-i18n="services.list.${index}.title"></h3>
      <p class="text-secondary leading-relaxed font-light mt-auto" data-i18n="services.list.${index}.description"></p>
    `
    grid.appendChild(card)
  })
}

function renderProcess() {
  const list = document.querySelector('#process-steps')
  for (let index = 0; index < 6; index += 1) {
    const even = index % 2 === 0
    const step = document.createElement('div')
    step.className = `process-step relative flex flex-col md:flex-row items-center w-full group${even ? ' md:flex-row-reverse' : ''}`
    step.innerHTML = `
      <div class="absolute left-6 md:left-1/2 w-4 h-4 rounded-full bg-background border-2 border-accent -translate-x-1/2 z-10 shadow-[0_0_15px_rgba(239,68,68,0.6)] group-hover:shadow-[0_0_25px_rgba(239,68,68,1)] group-hover:scale-125 transition-all duration-500"></div>
      <div class="w-full md:w-1/2 pl-16 md:pl-0 ${even ? 'md:pr-16 md:text-right' : 'md:pl-16 md:text-left'}">
        <div class="text-accent text-sm font-bold tracking-widest mb-2 font-mono">${String(index + 1).padStart(2, '0')}</div>
        <h3 class="text-3xl font-semibold mb-4 text-white" data-i18n="process.steps.${index}.title"></h3>
        <p class="text-secondary font-light leading-relaxed" data-i18n="process.steps.${index}.desc"></p>
      </div>
    `
    list.appendChild(step)
  }
}

function renderPortfolio() {
  const grid = document.querySelector('#portfolio-grid')
  PROJECT_IMAGES.forEach((image, index) => {
    const card = document.createElement('div')
    card.className = 'portfolio-card group cursor-pointer flex flex-col'
    card.innerHTML = `
      <div class="relative w-full aspect-[4/3] rounded-2xl overflow-hidden mb-6 bg-surface/50">
        <img
          src="${image}"
          alt=""
          data-i18n-alt="portfolio.projects.${index}.title"
          class="portfolio-img absolute top-0 left-0 w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-700 ease-out"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent opacity-60 group-hover:opacity-20 transition-opacity duration-500"></div>
      </div>
      <div>
        <h3 class="text-2xl font-semibold mb-3 text-white group-hover:text-accent group-hover:drop-shadow-[0_0_8px_rgba(239,68,68,0.8)] transition-all duration-300" data-i18n="portfolio.projects.${index}.title"></h3>
        <p class="text-secondary font-light text-sm mb-4 leading-relaxed" data-i18n="portfolio.projects.${index}.desc"></p>
      </div>
    `
    grid.appendChild(card)
  })
}

function initMotion() {
  const lenis = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
  })

  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((time) => {
    lenis.raf(time * 1000)
  })
  gsap.ticker.lagSmoothing(0)

  gsap.to('.floating-bg-1', {
    y: '100%',
    rotation: 45,
    ease: 'none',
    scrollTrigger: {
      trigger: 'body',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 2,
    },
  })

  gsap.to('.floating-bg-2', {
    y: '-80%',
    rotation: -30,
    ease: 'none',
    scrollTrigger: {
      trigger: 'body',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 3,
    },
  })

  gsap.to('.hero-parallax-wrapper', {
    y: '40%',
    opacity: 0.3,
    scale: 0.9,
    ease: 'none',
    scrollTrigger: {
      trigger: '.about-section',
      start: 'top bottom',
      end: 'top top',
      scrub: true,
    },
  })

  const heroLogo = document.querySelector('.hero-logo')
  const heroLogoParallax = document.querySelector('.hero-logo-parallax')
  const heroTitle = document.querySelector('.hero-title')
  const heroSlogan = document.querySelector('.hero-slogan')
  const heroBg = document.querySelector('.hero-bg')

  const tl = gsap.timeline()
  tl.fromTo(heroLogoParallax, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' })
    .fromTo(heroTitle, { y: 100, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out' }, '-=0.8')
    .fromTo(
      heroSlogan,
      { y: 20, opacity: 0, letterSpacing: '0.5em' },
      { y: 0, opacity: 1, letterSpacing: '0.15em', duration: 1.5, ease: 'power4.out' },
      '-=0.8',
    )

  gsap.to(heroLogo, {
    y: -15,
    duration: 3,
    yoyo: true,
    repeat: -1,
    ease: 'sine.inOut',
    delay: 1.2,
  })

  gsap.to(heroLogoParallax, {
    y: '60%',
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero-section',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.2,
    },
  })

  gsap.to(heroBg, {
    y: '30%',
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero-section',
      start: 'top top',
      end: 'bottom top',
      scrub: 1.5,
    },
  })

  const aboutCard = document.querySelector('.about-card')
  gsap.to(aboutCard, {
    y: -100,
    ease: 'power1.inOut',
    scrollTrigger: {
      trigger: '.about-section',
      start: 'top bottom',
      end: 'bottom top',
      scrub: 1,
    },
  })
  gsap.fromTo(
    aboutCard,
    { y: 60, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration: 1,
      ease: 'power4.out',
      scrollTrigger: {
        trigger: aboutCard,
        start: 'top 95%',
      },
    },
  )

  document.querySelectorAll('.service-card').forEach((card, index) => {
    gsap.to(card, {
      y: (index + 1) * -80,
      ease: 'power1.inOut',
      scrollTrigger: {
        trigger: '.services-section',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 1.5,
      },
    })
    gsap.fromTo(
      card,
      { opacity: 0, y: 50 },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 85%',
        },
      },
    )
  })

  gsap.fromTo(
    '.progress-line',
    { scaleY: 0 },
    {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.process-container',
        start: 'top 60%',
        end: 'bottom 80%',
        scrub: true,
      },
    },
  )

  document.querySelectorAll('.process-step').forEach((step, index) => {
    const even = index % 2 === 0
    gsap.fromTo(
      step,
      { x: even ? -100 : 100, y: 50, opacity: 0 },
      {
        x: 0,
        y: 0,
        opacity: 1,
        duration: 1,
        ease: 'power4.out',
        scrollTrigger: {
          trigger: step,
          start: 'top 85%',
          end: 'top 50%',
          scrub: 1,
        },
      },
    )
  })

  document.querySelectorAll('.portfolio-card').forEach((card) => {
    gsap.fromTo(
      card,
      { y: 80, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: card,
          start: 'top 85%',
        },
      },
    )
  })

  const switcher = document.querySelector('#language-switcher')
  gsap.from(switcher, {
    opacity: 0,
    y: -20,
    duration: 1,
    delay: 1.5,
    ease: 'power4.out',
  })
}

function bindLanguageSwitcher() {
  const button = document.querySelector('#language-switcher button')
  button.addEventListener('click', () => {
    const next = i18n.locale === 'en' ? 'fr' : 'en'
    gsap.to('.language-label', {
      y: -10,
      opacity: 0,
      duration: 0.2,
      stagger: 0.05,
      onComplete: () => {
        setLocale(next)
        gsap.fromTo('.language-label', { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, stagger: 0.05 })
      },
    })
  })
}

renderServices()
renderProcess()
renderPortfolio()
applyTranslations()
onLocaleChange(applyTranslations)
bindLanguageSwitcher()
initMotion()
