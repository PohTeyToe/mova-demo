import { accounts } from './data.js'

const $ = selector => document.querySelector(selector)
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`
const source = (text, url) => `<a href="${url}" target="_blank" rel="noopener">${text} ${icon('out')}</a>`
// A double-click counts as one. The page changes under the pointer, so the second click would press something new.
document.addEventListener('click', event => {
  if (event.detail < 2) return
  event.preventDefault()
  event.stopImmediatePropagation()
}, true)
const dialog = $('dialog')
const sheet = $('#sheet')
const motion = $('#motion')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const paths = ['M445 552V346', 'M445 552V498L315 433H300', 'M445 552V498L574 433H588']
let account
let evaluating
function configureMotion() {
  document.body.classList.toggle('paused', reduced.matches)
  motion.hidden = reduced.matches
  motion.setAttribute('aria-label', 'Pause motion')
  motion.innerHTML = icon('pause')
}
configureMotion()
reduced.onchange = configureMotion
motion.onclick = () => {
  const paused = document.body.classList.toggle('paused')
  motion.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion')
  motion.innerHTML = icon(paused ? 'play' : 'pause')
}

function number(i) { return String(i + 1).padStart(2, '0') }
accounts.forEach((item, i) => {
  const button = document.createElement('button')
  button.className = 'booth'
  button.setAttribute('aria-label', 'Pitch ' + item.name)
  button.innerHTML = `<span>${number(i)} <b>${item.name}</b></span>`
  button.onclick = () => item === account ? readPitch() : select(i)
  $('#booths').append(button)
})

function select(i) {
  account = accounts[i]
  const { name, event, url, buyer, idea, color } = account
  document.documentElement.style.setProperty('--brand', color)
  document.querySelectorAll('.booth').forEach((button, j) => button.setAttribute('aria-pressed', i === j))
  $('#track').setAttribute('d', paths[i])
  const traveler = $('.traveler')
  traveler.style.offsetPath = `path("${paths[i]}")`
  $('.walker').setAttribute('y', -105 * i)
  traveler.getAnimations({subtree:true}).forEach(animation => {
    const duration = animation.effect.getTiming().duration
    animation.currentTime = document.body.classList.contains('paused') ? duration * .6 : 0
  })
  $('#pitch').innerHTML = `
   <div class="eyebrow">${event.includes('2027') ? 'Upcoming booth' : 'Past booth'} <span>${number(i)} / 03</span></div>
   <h2>${name}</h2>
   <div class="event">${source(event, url)}</div>
   <div class="recipient"><span>Pitch</span> ${buyer}</div>
   <div class="idea">${idea}</div>
   <button id="view-pitch">Read the pitch ${icon('arrow')}</button>`
  $('#view-pitch').onclick = readPitch
}
function readPitch() {
  const {name, buyer, pitch} = account
  show('Sample email · MoVA to ' + name, 'To the ' + buyer.toLowerCase(), `
    <p class="draft">${pitch}</p>
    <button id="copy-pitch">${icon('copy')} Copy pitch</button><small role="status"></small>
    <div class="next"><b>In the meeting</b><p>Play the challenge, then show ${source('MoVA’s Wiz results', 'https://www.movarts.com/case-studies/wiz-sector-2025')}. Of 124 users, 119 became unique contacts. Ask which choices would earn a call from ${name}’s team.</p></div>
    <button class="primary" id="preview">Try the booth demo ${icon('arrow')}</button>`)
  $('#preview').onclick = scan
  $('#copy-pitch').onclick = async event => {
    const button = event.currentTarget
    const message = button.nextElementSibling
    try {
      await navigator.clipboard.writeText(pitch)
      button.innerHTML = icon('check') + ' Copied'
      message.textContent = ''
    } catch {
      const range = document.createRange()
      range.selectNodeContents(button.previousElementSibling)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      message.textContent = 'Text selected. Copy manually.'
    }
  }
}
select(0)

function show(label, title, content) {
  sheet.innerHTML = `<div class="eyebrow">${label}</div><h2 tabindex="-1" id="title">${title}</h2>${content}`
  if (!dialog.open) dialog.showModal()
  $('#title').focus({ preventScroll: true })
  dialog.scrollTop = 0
}
$('#close-dialog').onclick = () => dialog.close()
dialog.onclick = event => {
  if (event.target !== dialog) return
  const box = dialog.getBoundingClientRect()
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close()
}
$('#sources').onclick = () => {
  show('Independent demo', 'Sources & scope', `
   <p>${source('MoVA at Fortinet FCS West 2026', $('#study').href)}<br>MoVA reports about half of all active players reached each sponsor booth. This measures visits only.</p>
   <p>${source('MoVA at Wiz’s SecTOR 2025 booth', 'https://www.movarts.com/case-studies/wiz-sector-2025')}<br>119 unique contacts from 124 users. One booth, with no reported deal count.</p>
   ${accounts.map(item => `<p>${source(item.name, item.url)}<br>${item.evidence}${item.productURL ? ' ' + source('Data access governance', item.productURL) : ''}</p>`).join('')}
   <small>Checked December 2026. I’d start with Varonis because its booth is announced. Confirm the other two teams’ next events before outreach. The floor, pitches, games and follow-ups are independent examples. No affiliation is implied.</small>`)
}

function scan() {
  const { name, game, question, options, correct, hint } = account
  show(`${name} · Sample attendee`, game, `
   <div class="scan">${icon('scan')} QR scan simulated <span>1 / 3</span></div>
   <h3>${question}</h3>
   <div class="choices">${options.map(choice => `<button><span class="art">${icon(account.art)}</span>${choice}${icon('arrow')}</button>`).join('')}</div>
   <div role="status" class="hint"></div>`)
  sheet.querySelectorAll('.choices button').forEach((button, i) => {
    button.onclick = () => {
      if (i === correct) return qualify()
      button.classList.add('miss')
      $('.hint').textContent = 'Try again. ' + hint
    }
  })
}
$('#try').onclick = scan

function qualify() {
  show(`${account.name} · Sample attendee`, 'Good catch!', `
   <div class="success">${icon('check')} ${account.lesson}</div>
   <h3>${account.evaluation}</h3>
   <div class="choices"><button id="now">Yes, this quarter ${icon('arrow')}</button>
   <button id="later">Just exploring ${icon('arrow')}</button></div>
   <p class="step">2 / 3 · Choose your timing</p>`)
  $('#now').onclick = () => consent(true)
  $('#later').onclick = () => consent(false)
}
function consent(now) {
  evaluating = now
  show(`${account.name} · Sample attendee`, 'After the booth', `
   <h3>What may ${account.name} email you?</h3>
   <div class="choices"><button id="demo">Invite me to a demo ${icon('arrow')}</button>
   <button id="tip">One practical tip only ${icon('arrow')}</button>
   <button id="none">No contact ${icon('arrow')}</button></div>
   <p class="step">3 / 3 · Simulation only. Nothing is sent.</p>`)
  for (const id of ['demo','tip','none']) $('#' + id).onclick = () => handoff(id)
}

function handoff(request) {
  const { name, topic, game, focus, tip } = account
  const demo = request === 'demo'
  const none = request === 'none'
  const priority = evaluating ? 'Reply today' : 'Offer a walkthrough'
  const title = none ? 'No outreach' : demo ? priority : 'Send one tip only'
  const when = evaluating ? 'Evaluating this quarter' : 'Just exploring'
  const message = demo
    ? `Thanks for playing “${game}.” You asked for a demo on ${topic}. ${evaluating ? 'For your review this quarter, could we spend 15 minutes on' : 'While you explore, could we show you'} ${focus}?`
    : `Thanks for playing “${game}.” Here’s the ${topic} tip you asked for. ${tip}`
  show(`${name} · Sample follow-up`, title, `
   <div class="record">${topic} · ${when} · ${none ? 'Declined contact' : demo ? 'Demo requested' : 'One tip requested'}</div>
   ${none ? '<p>Leave this visitor out of email and call lists, regardless of timing.</p>' :
      `<p class="message">${message}</p><small>${demo ? 'Send a demo invitation only.' : 'No sales sequence.'} No email sent.</small>`}
   <button class="primary" id="back">Back to the ${name} booth ${icon('arrow')}</button>
   <button id="again">Play again</button>`)
  $('#again').onclick = scan
  $('#back').onclick = () => dialog.close()
}
