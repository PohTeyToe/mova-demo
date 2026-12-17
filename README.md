# Floor Pass

An independent, browser-only prospecting demo for MoVA. Choose a booth, read or copy its sample outreach, then play the experience as an attendee. Try “No contact” after choosing this quarter to see how permission changes the result.

## Run

With Python 3 installed, run `python3 -m http.server 46122 --bind 127.0.0.1` here and open <http://127.0.0.1:46122/>. The static site consists of `index.html`, `style.css`, `app.js`, `data.js` and `assets/`. No bundling, keys or runtime packages. Use HTTP for ES modules. Clipboard writing requires localhost or HTTPS and has a manual fallback.

## Test

Use Node 22+ and Python 3. The Playwright runner starts a loopback server or reuses the one already listening at the address above.

```sh
npm ci
npx playwright install chromium
CHECK_LINKS=1 EVIDENCE=../mova-qa/screens npm test
```

Set `CHROMIUM_PATH` to reuse a compatible Chromium executable. Offline, `npm test` omits the external page checks. The opt-in link tests click through to the original documents with third-party subresources blocked. The remaining checks cover every booth, every answer, timing and permission, copying and its fallback, interrupted flows, animation, keyboard dismissal, and narrow layouts. Phone testing uses Chromium emulation.

## Scope

MoVA published the Fortinet and Wiz results. The three target accounts published their own event plans. See [PRODUCT.md](PRODUCT.md) and the on-page Sources panel. The miniature, booth layouts, visitor, proposed buyer roles, messages, games and decision rules are original examples. No affiliation, customer status, future attendance beyond published plans or expected return is implied.

Scanning is simulated. The decorative placards do not encode destinations. All choices stay in the open page. There is no capture, sending, scheduling, analytics, persistent storage or CRM connection. Only Copy pitch writes to the clipboard. The case-study and event links open external pages.

The scene and walk cycle were modeled and rendered in Blender for this project. The browser animates a sprite over the selected route. DM Sans is self-hosted under the [SIL Open Font License](assets/DM-Sans-OFL.txt).
