"""Browser tests. Run from anywhere: python3 tools/e2e.py"""
import functools, http.server, os, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = 'http://127.0.0.1:%d/' % srv.server_port
results = []
def check(name, ok, extra=''):
    results.append(ok); print(('PASS ' if ok else 'FAIL ') + name, extra)
G = 'WLDebug.game()'
def ev(pg, s): return pg.evaluate(s)
def tap(pg, h):
    r = pg.locator('#board').bounding_box(); q = ev(pg, f'{G}.model.holes[{h}]')
    pg.mouse.click(r['x'] + q[0] / 600 * r['width'], r['y'] + q[1] / 720 * r['height'])
def move(pg, f, t):
    tap(pg, f); tap(pg, t); pg.wait_for_timeout(520)
def state(pg): return ev(pg, f'JSON.stringify({G}.state)')
def solve(pg):
    for f, t in ev(pg, f'{G}.model.solve({G}.state,20000).solution'): move(pg, f, t)
def level(pg, n):
    if ev(pg, 'document.getElementById("play").hidden') is False:
        ev(pg, 'document.querySelector("[data-act=pause]").click()'); pg.click('#card [data-act=home]')
    pg.click('[data-act=levels]'); pg.click(f'[data-act=classic][data-n="{n}"]'); pg.wait_for_timeout(150)

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 1280, 'height': 800}); pg = c.new_page(); errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    pg.goto(URL + 'game.html')
    check('audio not started before interaction', ev(pg, 'WLAudio.state()') == 'none')
    pg.click('[data-act=playClassic]')
    check('audio starts after a click', ev(pg, 'WLAudio.state()') == 'running')
    sol = ev(pg, f'{G}.level.solution')
    tap(pg, sol[0][0]); check('screw selection', ev(pg, f'{G}.sel') == sol[0][0])
    tap(pg, sol[0][0]); check('screw deselection', ev(pg, f'{G}.sel') == -1)
    for f, t in sol: move(pg, f, t)
    pg.wait_for_selector('text=Level Complete', timeout=4000)
    s = ev(pg, 'WLDebug.save()')
    check('level completion, stars, coins, best moves, unlock', s['levels']['1']['stars'] == 3 and s['coins'] > 150 and s['unlocked'] == 2 and s['levels']['1']['moves'] == len(sol))
    pg.click('#card [data-act=next]'); check('next level', ev(pg, f'{G}.n') == 2)
    pg.reload(); s = ev(pg, 'WLDebug.save()')
    check('progress survives refresh', s['unlocked'] == 2 and '1' in s['levels'])

    ev(pg, "(()=>{var s=WLDebug.save();s.unlocked=100;s.coins=1000;localStorage.setItem('woodlock.save',JSON.stringify(s))})()")
    # the game saves its in-memory copy on pagehide, so edit that copy too
    ev(pg, "(()=>{var s=WLDebug.save();s.unlocked=100;s.coins=1000})()"); pg.reload()
    level(pg, 40)
    start = state(pg)
    occ = ev(pg, f'{G}.state.occ'); sol = ev(pg, f'{G}.level.solution')
    other = [i for i, o in enumerate(occ) if o and i != sol[0][0] and ev(pg, f'{G}.model.clear({G}.state,{i})')]
    tap(pg, sol[0][0]); tap(pg, other[0]); check('occupied hole not accepted (selection switches)', state(pg) == start)
    tap(pg, other[0])
    hidden = ev(pg, f'{G}.model.holes.map((h,i)=>i).filter(i=>!{G}.model.clear({G}.state,i))')
    check('covered holes exist and are rejected by rules', len(hidden) > 0 and not ev(pg, f'{G}.model.canPlace({G}.state,{hidden[0]})||{G}.model.canSelect({G}.state,{hidden[0]})'), f'({len(hidden)} covered)')
    move(pg, *sol[0]); after = state(pg); check('screw movement', after != start and ev(pg, f'{G}.moves') == 1)
    pg.keyboard.press('u'); check('undo restores state', state(pg) == start and ev(pg, f'{G}.moves') == 0)
    move(pg, *sol[0]); pg.reload(); pg.click('[data-act=continue]')
    check('unfinished board resumes after refresh', state(pg) == after)
    pg.keyboard.press('r'); check('restart restores original', state(pg) == start)
    pg.click('[data-act=hint]'); h = ev(pg, f'{G}.hint')
    check('hint is a legal move', ev(pg, f'{G}.model.canSelect({G}.state,{h[0]}) && {G}.model.canPlace({G}.state,{h[1]})'))
    n = ev(pg, f'{G}.model.holes.length'); pg.click('[data-act=extra]')
    check('extra hole added, empty and usable', ev(pg, f'{G}.model.holes.length') == n + 1 and ev(pg, f'{G}.model.canPlace({G}.state,{n})'))
    pg.keyboard.press('r')
    pg.click('[data-act=hammer]')
    pl = ev(pg, f'{G}.level.planks.length - 1'); seg = ev(pg, f'{G}.level.planks[{pl}].segs[0]')
    r = pg.locator('#board').bounding_box(); x = seg[0][0] * .7 + seg[1][0] * .3; y = seg[0][1] * .7 + seg[1][1] * .3
    pg.mouse.click(r['x'] + x / 600 * r['width'], r['y'] + y / 720 * r['height']); pg.wait_for_timeout(60)
    check('hammer removes a plank with falling animation', ev(pg, f'{G}.state.alive[{pl}]') == 0 and ev(pg, 'WLDebug.save().boosters.hammer') == 1)
    pg.click('[data-act=undo]'); check('undo after hammer', state(pg) == start)

    for n in (12, 30, 65, 100):
        level(pg, n); pg.keyboard.press('r'); planks = ev(pg, f'{G}.level.planks.length')
        for f, t in ev(pg, f'{G}.level.solution'): move(pg, f, t)
        pg.wait_for_selector('text=Level Complete', timeout=5000)
        check(f'level {n} played to completion by clicks ({planks} planks)', True)
        pg.click('#card [data-act=home]')

    bad = ev(pg, "(()=>{var f=[];['classic','challenge','daily'].forEach(k=>WLLevels[k].forEach(l=>{if(WLCore.validate(l).length)f.push(l.id)}));return f})()")
    check('all 100 classic + 20 challenge + 60 daily levels load and validate', not bad and ev(pg, 'WLLevels.classic.length') == 100)

    pg.click('[data-act=daily]'); a = ev(pg, f'{G}.level.id'); solve(pg); pg.wait_for_selector('text=Level Complete', timeout=5000)
    check('daily puzzle completes and is saved', len(ev(pg, 'WLDebug.save().daily.done')) == 1, a)
    check('daily selection is date based', ev(pg, "WLDebug.dailyIndex('2026-12-05')===WLDebug.dailyIndex('2026-12-05') && WLDebug.dailyIndex('2026-12-05')!==WLDebug.dailyIndex('2026-12-06')"))
    pg.click('#card [data-act=home]'); pg.click('[data-act=endless]'); ok = True
    for i in range(3):
        ok = ok and ev(pg, f'WLCore.validate({G}.level).length') == 0
        solve(pg); pg.wait_for_selector('text=Level Complete', timeout=5000); pg.click('#card [data-act=next]'); pg.wait_for_timeout(200)
    check('endless generates valid boards and advances', ok and ev(pg, 'WLDebug.save().endless.stage') == 4)
    times = ev(pg, "(()=>{var out=[];for(var s=1;s<=30;s++){var t=performance.now(),tier=Math.min(6,1+Math.floor((s-1)/3)),l=null;for(var i=0;!l&&i<6;i++)l=WLGen.generate(7*7919+s*131+i,tier,((s-1)%3)/2);out.push(l&&!WLCore.validate(l).length?performance.now()-t:-1)}return out})()")
    check('endless stages 1-30 all generate', min(times) >= 0, f'(slowest {max(times):.0f} ms)')
    ev(pg, 'document.querySelector("[data-act=pause]").click()'); pg.click('#card [data-act=home]')
    pg.click('[data-act=challenges]'); pg.click('[data-act=challenge][data-n="1"]')
    check('challenge has a move limit', ev(pg, f'{G}.limit > {G}.level.par'))
    solve(pg); pg.wait_for_selector('text=Challenge reward', timeout=5000); check('challenge completes with reward', True)
    pg.click('#card [data-act=home]'); pg.click('[data-act=challenges]'); pg.check('#timed'); pg.click('[data-act=challenge][data-n="2"]')
    ev(pg, f'{G}.time = {G}.timeLimit'); pg.wait_for_selector('text=Time is up', timeout=3000); check('timed challenge expires', True)
    pg.click('#card [data-act=home]'); pg.click('[data-act=settings]')
    ev(pg, "(()=>{for(const [k,v] of [['master',.3],['music',.2],['sfx',.4]]){var e=document.querySelector(`[data-set=${k}]`);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}})()")
    pg.uncheck('[data-set=soundOn]'); pg.uncheck('[data-set=musicOn]'); pg.reload(); s = ev(pg, 'WLDebug.save().settings')
    check('volume and mute settings persist', s['master'] == .3 and s['music'] == .2 and not s['soundOn'] and not s['musicOn'])
    ev(pg, 'WLAudio.init()'); ev(pg, 'WLAudio.apply({master:1,sfx:1,music:1,soundOn:true,musicOn:true});WLAudio.names.forEach(n=>WLAudio.play(n));WLAudio.music("menu")')
    pg.wait_for_timeout(500); check('every sound effect and music scheduler run without errors', not errors)
    ev(pg, "localStorage.setItem('woodlock.save','{broken')"); p2 = c.new_page(); p2.on('pageerror', lambda e: errors.append(str(e)))
    pg.close(); p2.goto(URL + 'game.html')
    check('corrupt save recovers', p2.locator('[data-act=playClassic]').is_visible())

    d = c.new_page(); d.route('**/super-hop/**', lambda r: r.fulfill(status=200, body='')); d.on('pageerror', lambda e: errors.append(str(e))); d.goto(URL + 'index.html'); d.wait_for_timeout(1200)
    check('detail page: preview plays, no engine loaded', d.locator('iframe').count() == 0 and d.evaluate("document.querySelector('video').currentTime>0"))
    box = d.locator('#frame').bounding_box(); check('preview is limited size, not fullscreen', box['height'] < 800 and box['width'] < 1280 and not d.evaluate('!!document.fullscreenElement'))
    check('suggested game card shown', d.locator('#suggested a').count() == 1)
    d.click('#play'); f = d.frame_locator('iframe'); f.locator('[data-act=playClassic]').click()
    check('Play Now starts game in container', f.locator('#board').is_visible() and not d.evaluate('!!document.fullscreenElement'))
    fr = d.frames[1]; fr.evaluate('window.__mark=1')
    d.click('#full'); d.wait_for_timeout(500); check('fullscreen enters', d.evaluate("document.fullscreenElement && document.fullscreenElement.id==='frame'") is True)
    d.click('#exit'); d.wait_for_timeout(500); check('fullscreen exits, game not reloaded', not d.evaluate('!!document.fullscreenElement') and fr.evaluate('window.__mark') == 1)

    for name, w, h, touch in [('desktop', 1920, 1080, False), ('laptop', 1366, 768, False), ('tablet', 820, 1180, True), ('phone portrait', 360, 640, True), ('small phone', 320, 568, True), ('phone landscape', 740, 360, True), ('phone in detail frame', 326, 436, True)]:
        x = b.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch, device_scale_factor=2 if touch else 1); q = x.new_page()
        q.on('pageerror', lambda e: errors.append(str(e))); q.goto(URL + 'game.html'); q.click('[data-act=playClassic]'); q.wait_for_timeout(300)
        rects = q.evaluate("[...document.querySelectorAll('#board,.boost button,[data-act=pause]')].map(e=>{var r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})")
        inside = all(r[0] >= -1 and r[1] >= -1 and r[2] <= w + 1 and r[3] <= h + 1 for r in rects)
        bh = rects[1][3] - rects[1][1]
        if touch:
            mv = q.evaluate(f'{G}.level.solution[0]')
            for hole in mv:
                r = q.locator('#board').bounding_box(); pt = q.evaluate(f'{G}.model.holes[{hole}]')
                q.touchscreen.tap(r['x'] + pt[0] / 600 * r['width'], r['y'] + pt[1] / 720 * r['height'])
            q.wait_for_timeout(600); inside = inside and q.evaluate(f'{G}.moves') == 1
        check(f'{name} {w}x{h}: nothing clipped' + (', touch move works' if touch else ''), inside, f'(board {bh:.0f}px tall)')
        q.screenshot(path=os.path.join(os.environ.get('SHOTS', '/dev/shm'), name.replace(' ', '_') + '.png')); x.close()
    x = b.new_page(); x.goto(URL + 'game.html'); x.click('[data-act=playClassic]'); x.click('#board', position={'x': 5, 'y': 5})
    x.evaluate(f'{G}.sel = {G}.level.solution[0][0]'); n0 = x.evaluate('WLDebug.frames()'); x.wait_for_timeout(2000)
    print('INFO animated frames per second (headless):', (x.evaluate('WLDebug.frames()') - n0) / 2)
    check('no page or console errors', not errors, str(errors[:5]))
    b.close()
print(f'\n{sum(results)}/{len(results)} checks passed')
raise SystemExit(0 if all(results) else 1)
