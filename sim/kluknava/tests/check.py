"""Run in a disposable browser profile. Offline game, scripted courier drives and vehicle checks."""

import os
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM") or None,
        headless=True,
        args=[
            "--enable-unsafe-swiftshader",
            "--use-angle=swiftshader",
            "--disable-dev-shm-usage",
            "--ignore-gpu-blocklist",
        ],
    )
    page = browser.new_page(viewport={"width": 1140, "height": 700})
    page.context.set_offline(True)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on(
        "console", lambda m: errors.append(m.text[:500]) if m.type == "error" else None
    )
    # Advance physics in deterministic increments instead of depending on GPU speed.
    page.add_init_script(
        "const raf=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='loop'?0:raf(f)"
    )
    page.goto((root / "index.html").as_uri(), timeout=120000)
    page.wait_for_selector("#loader", state="hidden", timeout=90000)
    ev = page.evaluate
    assert ev(
        "performance.getEntriesByType('resource').every(e=>!e.name.startsWith('http'))"
    )
    assert ev(
        "byNumber.size===663 && buildings.length===1779 && !!vehicleParts.steering && tires.length===4"
    )
    assert ev("trafficFleet.length>5 && signSites.length>5 && shops.length===5")
    # A stale or duplicate frame once left just the wheels visible. Check that the
    # painted body is actually submitted to the main camera on the next valid frame.
    assert ev("""() => {
        const paint = vehicleParts.body.children.find(m => m.material === carMats[20]);
        const saved = paint.onAfterRender;
        let painted = false;
        paint.onAfterRender = (r, s, cam) => { if (cam === camera) painted = true };
        const t = performance.now();
        loop(t);
        dirty = true;
        loop(t - 1.6);
        loop(t);
        const skipped = previous === t && !painted;
        drive(0);
        drive(-0.002);
        drive(NaN);
        dirty = true;
        loop(t + 16.7);
        paint.onAfterRender = saved;
        return skipped && painted && [car.accel, car.pitch, car.roll].every(Number.isFinite)
            && paint.matrixWorld.elements.every(Number.isFinite)
            && vehicleParts.steering.matrixWorld.elements.every(Number.isFinite);
    }"""), "Octavia body missing after non-advancing frame timestamps"
    assert ev("document.querySelectorAll('.offer').length===3")
    ev("document.querySelector('[data-choice=\"2\"]').click();$('accept').click()")
    assert ev("job.shop.id==='201'&&leg==='pickup'&&guide.D[nearest(car).n.i]>50")
    ev("mapOpen();$('lookup').value='294';$('find').requestSubmit();$('sat').click()")
    assert ev("$('readout').textContent.includes('MILK')&&bigView.sat")
    ev(
        "closeModal();confirmCancel();$('discard').click();pause();$('sources').click();$('back').click();$('resume').click()"
    )
    ev("mapOpen();$('lookup').value='176';$('find').requestSubmit();$('go').click()")
    assert ev("guide.goal.bl.num==='176' && leg==='free'")
    ev("confirmCancel();clearKeys()")
    for key in ["n", "l", "c"]:
        page.keyboard.press(key)
    ev(
        "view(.04);atmosphere(.03);hud();reflectBehind(performance.now());renderer.render(scene,camera)"
    )
    assert ev(
        "insideCar && weather.night && weather.lamps && headlamps[0].intensity>50"
    )
    for key in ["l", "n", "c", "c", "g"]:
        page.keyboard.press(key)
    assert ev("!insideCar || ui.cam===0")
    assert ev("box.manual && !weather.lamps && !weather.night")
    page.keyboard.press("g")
    for mode in ["N", "R", "P", "D"]:
        page.keyboard.press("x")
        assert ev("box.mode") == mode
    ev("car.accel=NaN;car.pitch=NaN;recover();Object.assign(car,spawn,{yaw:2.03504,grade:0});view(.02)")
    assert ev("car.accel===0 && car.pitch===0")
    page.keyboard.press("Escape")
    page.locator("#response").focus()
    page.keyboard.press("ArrowLeft")
    assert ev("steeringResponse===.95 && $('responseValue').value==='95 %'")
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    assert ev("$('response').value==='95'")
    page.locator("#response").focus()
    page.keyboard.press("ArrowRight")
    page.keyboard.press("Escape")
    assert ev("steeringResponse===1 && !ui.dialog")
    print(ev((root / "tests" / "handling.js").read_text(encoding="utf-8")), flush=True)
    checks = ev((root / "tests" / "vehicle.js").read_text(encoding="utf-8"))
    print(checks, flush=True)
    assert (
        checks["npc"]["before"] > 20
        and 4 < checks["npc"]["after"] < 8
        and checks["npc"]["speed"] < 0.4
    )
    assert checks["rev"][0] < 0 and checks["rev"][1] == -1
    assert checks["turn"][2][0] != checks["turn"][2][1] and checks["turn"][-1] != 0
    assert checks["blocked"] == 0 and checks["out"] == 0
    assert 8 < checks["sprint"] < 10 and len(checks["shifts"]) >= 5
    ev("if(!ui.sound) switchSound()")
    page.keyboard.press("w")
    assert ev("audioContext.state==='running' && layers.length===3")
    page.keyboard.up("w")
    assert ev("""async()=>{audioDrive();let an=audioContext.createAnalyser();engineGain.connect(an);
        await new Promise(r=>setTimeout(r,350));let d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);return Math.max(...d)>.0005}""")
    ev("switchSound();Object.assign(car,spawn,{yaw:2.03504,grade:0});generateOrders()")
    result = ev((root / "tests" / "routes.js").read_text(encoding="utf-8"))
    print(result, flush=True)
    assert len(result) == 5 and all(
        row["passes"] == 2 and row["leg"] is None for row in result
    )
    print(ev((root / "tests" / "scenery.js").read_text(encoding="utf-8")), flush=True)
    print(ev((root / "tests" / "render.js").read_text(encoding="utf-8")), flush=True)
    assert not errors, errors
    browser.close()
    print("OK")
