import { test, expect } from '@playwright/test'
import { accounts } from '../data.js'
import { mkdir } from 'node:fs/promises'

const button = (root, name) => root.getByRole('button', {name, exact:true})
const tap = (root, name) => button(root, name).click()
const evidence = process.env.EVIDENCE
const base = 'http://127.0.0.1:46122'
const studies = [
  'https://www.movarts.com/case-studies/fortinet-fcswest2026',
  'https://www.movarts.com/case-studies/wiz-sector-2025'
]
async function shot(page, name, fullPage = false) {
  if (!evidence) return
  const dir = evidence + '/' + page.viewportSize().width
  await mkdir(dir, {recursive:true})
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)
    .map(a => a.finished)))
  await page.screenshot({path: dir + '/' + name + '.png', fullPage})
}
async function fit(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width)
  const dialog = page.getByRole('dialog')
  if (await dialog.count()) expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
}
test.beforeEach(async ({page}) => {
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('console', msg => { if(msg.type() === 'error') errors.push(msg.text()) })
  page.on('requestfailed', request => errors.push(request.url()))
  page.on('request', request => {
    if (request.method() !== 'GET' || !request.url().startsWith(base + '/')) errors.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', {name:'Varonis'})).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  page.errors = errors
})
test.afterEach(({page}) => { expect(page.errors).toEqual([]) })

test('motion, pause, reduced motion and breakpoints', async ({page}) => {
  const walker = page.locator('.traveler')
  const distance = () => walker.evaluate(el => getComputedStyle(el).offsetDistance)
  await expect.poll(async () => parseFloat(await distance())).toBeGreaterThan(28)
  await shot(page, 'floor')
  const first = await distance()
  // Capture the same floor five seconds later, with the real animation running.
  await page.waitForTimeout(5000)
  expect(await distance()).not.toBe(first)
  await shot(page, 'floor-five-seconds')
  await tap(page, 'Pause motion')
  await walker.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.ready)))
  expect(await walker.evaluate(el => el.getAnimations()[0].playState)).toBe('paused')
  const frozen = await distance()
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  expect(await distance()).toBe(frozen)
  await tap(page,'Pitch Huntress')
  await expect(page.getByRole('heading',{name:'Huntress'})).toBeVisible()
  await tap(page, 'Play motion')
  await expect.poll(async () => parseFloat(await distance()),{intervals:[100,200]}).toBeGreaterThan(76)
  await shot(page,'Huntress-walker')
  await tap(page,'Pitch Zscaler')
  await expect.poll(async () => parseFloat(await distance()),{intervals:[100,200]}).toBeGreaterThan(76)
  await shot(page,'Zscaler-walker')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(button(page,'Pause motion')).toBeHidden()
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBe(0)
  for (const width of [320,370,371,600,601,768,900,901,1024,1120,1121,1280,1440]) {
    await page.setViewportSize({width, height: width === 320 ? 568 : 780})
    await fit(page)
    await tap(page, 'Try the booth demo')
    await fit(page)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

test('all booth pitches, all quiz answers and every permission and timing combination', async ({page,context}) => {
  const dialog = page.getByRole('dialog')
  await context.grantPermissions(['clipboard-write','clipboard-read'])
  await tap(page,'Pause motion')
  for (const account of accounts) {
    const {name, pitch, options, correct, tip, game, focus} = account
    if (name !== 'Varonis') await tap(page, 'Pitch '+name)
    await expect(button(page, 'Pitch '+name)).toHaveAttribute('aria-pressed','true')
    await expect(page.getByRole('link',{name:account.event})).toHaveAttribute('href',account.url)
    await fit(page)
    await shot(page, name, true)
    await tap(page, 'Read the pitch')
    await expect(dialog).toContainText(pitch)
    await expect(dialog.getByRole('link')).toHaveAttribute('href',studies[1])
    await fit(page)
    await shot(page, name+'-pitch')
    await tap(dialog, 'Copy pitch')
    await expect(button(dialog,'Copied')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(pitch)
    await tap(dialog,'Try the booth demo')
    for (const now of [true,false]) {
      for (const request of ['Invite me to a demo','One practical tip only','No contact']) {
        const demo = request === 'Invite me to a demo'
        const none = request === 'No contact'
        await expect(dialog).toHaveAccessibleName(game)
        await fit(page)
        if (demo && now) {
          await shot(page, name+'-challenge')
          for(const [i,option] of options.entries()) {
            if (i === correct) continue
            await tap(dialog,option)
            await expect(dialog.getByRole('status')).toContainText(account.hint)
          }
          await shot(page, name+'-retry')
        }
        await tap(dialog,options[correct])
        await expect(dialog).toContainText(account.lesson)
        await fit(page)
        if (demo && now) await shot(page,name+'-timing')
        await tap(dialog,now?'Yes, this quarter':'Just exploring')
        await expect(dialog).toContainText('What may '+name+' email you?')
        if (demo && now) await shot(page,name+'-consent')
        await tap(dialog,request)
        const title = none?'No outreach':demo?(now?'Reply today':'Offer a walkthrough'):'Send one tip only'
        await expect(dialog).toHaveAccessibleName(title)
        await expect(dialog).toContainText(now?'Evaluating this quarter':'Just exploring')
        if (none) {
          await expect(dialog).toContainText('Leave this visitor out')
          await expect(dialog).not.toContainText('Thanks for playing')
        } else {
          await expect(dialog).toContainText(demo?focus:tip)
          await expect(dialog).toContainText('No email sent.')
          if(!demo) await expect(dialog).not.toContainText('15 minutes')
        }
        await fit(page)
        if (demo || now) await shot(page,name+'-'+title.replaceAll(' ','-'))
        if (none && !now) await tap(dialog,'Back to the '+name+' booth')
        else await tap(dialog,'Play again')
      }
    }
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('heading',{name})).toBeVisible()
  }
})

test('clipboard refusal, retry, interruption, repeated selection and reset', async ({page,context}) => {
  await context.grantPermissions(['clipboard-write','clipboard-read'])
  await page.evaluate(() => {
    const original = navigator.clipboard.writeText.bind(navigator.clipboard)
    navigator.clipboard.writeText = () => {
      navigator.clipboard.writeText = original
      return Promise.reject(new DOMException('Blocked','NotAllowedError'))
    }
  })
  await tap(page,'Pitch Varonis')
  const dialog=page.getByRole('dialog')
  await tap(dialog,'Copy pitch')
  await expect(dialog.getByRole('status')).toContainText('Text selected')
  expect(await page.evaluate(()=>getSelection().toString())).toBe(accounts[0].pitch)
  await shot(page,'copy-refused')
  await tap(dialog,'Copy pitch')
  await expect(button(dialog,'Copied')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(button(page,'Pitch Varonis')).toBeFocused()
  await tap(page,'Try the booth demo')
  await tap(dialog,accounts[0].options[1])
  await tap(dialog,'Close')
  await tap(page,'Pitch Zscaler')
  await tap(page,'Try the booth demo')
  await expect(dialog).toHaveAccessibleName(accounts[2].game)
  await page.mouse.click(2,2)
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(button(page,'Pitch Varonis')).toHaveAttribute('aria-pressed','true')
  await expect(dialog).toHaveCount(0)
})

test('a double-click counts as one click', async ({page,isMobile}) => {
  test.skip(isMobile,'Mouse double-click on the desktop layout')
  const dialog = page.getByRole('dialog')
  const twice = async (root, name) => {
    const box = await button(root,name).boundingBox()
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2)
  }
  await tap(page,'Pause motion')
  await twice(page,'Try the booth demo')
  await expect(dialog).toHaveAccessibleName(accounts[0].game)
  await twice(dialog,accounts[0].options[accounts[0].correct])
  await expect(dialog).toHaveAccessibleName('Good catch!')
  await twice(dialog,'Yes, this quarter')
  await expect(dialog).toHaveAccessibleName('After the booth')
  await tap(dialog,'No contact')
  await expect(dialog).toContainText('Declined contact')
  await twice(dialog,'Back to the Varonis booth')
  await expect(dialog).toHaveCount(0)
  await expect(button(page,'Pitch Varonis')).toHaveAttribute('aria-pressed','true')
})

test('all links open the cited public pages', async ({page,context}) => {
  test.skip(!process.env.CHECK_LINKS,'Opt-in network check')
  const dialog=page.getByRole('dialog')
  // Make real document requests, with no third-party scripts or trackers.
  await context.route('https://**',route=>route.request().resourceType()==='document'?route.continue():route.abort())
  const visit = async (link, expected) => {
    await expect(link).toHaveAttribute('href',expected)
    const opened = page.waitForEvent('popup')
    const loaded = context.waitForEvent('response', res=>res.url()===expected && res.request().resourceType()==='document')
    await link.click()
    const tab = await opened
    const response = await loaded
    expect(response.status()).toBe(200)
    expect((await response.body()).length).toBeGreaterThan(5000)
    await tab.close()
  }
  await visit(page.getByRole('link',{name:/MoVA’s floor hunt/}),studies[0])
  for (const item of accounts) {
    if (item.name !== 'Varonis') await tap(page,'Pitch '+item.name)
    await visit(page.getByRole('link',{name:item.event}),item.url)
    await tap(page,'Read the pitch')
    await visit(dialog.getByRole('link'),studies[1])
    await tap(dialog,'Close')
  }
  await tap(page,'Sources')
  await fit(page)
  await shot(page,'sources')
  for (const [i,url] of [...studies,...accounts.flatMap(item=>[item.url,item.productURL].filter(Boolean))].entries()) {
    await visit(dialog.getByRole('link').nth(i),url)
  }
  await tap(dialog,'Close')
})
