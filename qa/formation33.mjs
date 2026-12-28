import { launch } from "./base.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { b, p } = await launch(),
  errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error" || m.text().includes("INVALID_OPERATION"))
    errors.push(m.text());
});
try {
  for (const [width, height, quality] of [
    [1280, 720, 2],
    [844, 390, 1],
    [390, 844, 0],
  ]) {
    await p.setViewport({ width, height, deviceScaleFactor: 1 });
    await p.goto("about:blank");
    await p.goto(pathToFileURL("release/Stellar-Assault-3D.html").href + "#qa");
    await p.waitForFunction(() => window.qa?.state === "menu");
    console.log(
      width,
      await p.evaluate((quality) => {
        qa.freeze = true;
        Object.assign(qa.store, {
          code: 0,
          cinema: false,
          sound: 0,
          music: 0,
          quality,
        });
        qa.act("mode0");
        qa.act("timing28");
        let frames = 0,
          n = 0,
          max = 0,
          maxAngle = 0,
          turns = 0;
        for (const coop of [false, true])
          for (let stage = 0; stage < 5; stage++) {
            const codes = coop ? [stage, 8 - stage] : [stage + 3];
            const g = Object.assign(
              qa.game,
              new qa.game.constructor(
                { stage, codes, cinema: false },
                qa.game.notify,
              ),
            );
            Object.assign(g, {
              entry: 0,
              nextWave: 999,
              travel: 1000,
              drops: [],
              shots: [],
            });
            const enemy = g.uidFor({
              dummy: true,
              kind: 0,
              t: 0,
              x: -2,
              y: 1.1,
              z: 37,
              vx: 0,
              vy: 0,
              vz: -10,
              hp: 10,
              max: 10,
              r: 0.7,
              bank: 0,
              seed: 0,
            });
            g.actors = [enemy];
            g.drop("repair", 3, -2, 23);
            g.shots = [
              { id: 41, x: 1, y: 0, z: 18, vz: 112, weapon: 0 },
              { id: 42, x: 4, y: -1, z: 27, vz: 80, weapon: 3 },
              { id: 43, x: -2, y: 1, z: 10, vz: -28, hostile: true },
            ].map((a) => ({ kind: 0, owner: 0, vx: 0, vy: 0, r: 0.25, ...a }));
            for (const [i, timer] of [
              2, 14, 43, 72, 95, 160, 241, 335, 359,
            ].entries()) {
              Object.assign(qa.store, {
                view: i % 4,
                calm: i === 5 || i === 6,
              });
              g.timer = timer;
              for (const pilot of g.team)
                Object.assign(pilot, {
                  x: (pilot.slot ? 1 : -1) * ((i % 4) + 0.6),
                  y: (i % 3) - 1,
                  z: (i % 4) * 0.6,
                  vx: 0,
                });
              qa.render({
                game: g,
                state: "play",
                stage,
                code: codes[0],
                t: timer,
                dt: 1 / 60,
                settings: qa.store,
              });
              const r = qa.course(g, qa.store.calm),
                s = qa.formation33(g);
              if (Math.abs(r.yaw) > 0.1) turns++;
              const c = Math.cos(r.bank),
                h = Math.sin(r.bank);
              // Independent lane evaluation. Position includes lane scale.
              // All pilot axes converge at the projected far centreline.
              function at({ x, y, z }, offset = 0) {
                const d = z + offset,
                  f = 1 + d * 0.023,
                  u = d * (1 - 31.2 / (52 + Math.max(0, d)));
                return [
                  (x * c - y * h) * f + r.yaw * u,
                  (y * c + x * h) * f + r.rise * u,
                  -d,
                ];
              }
              function test(key, o, actual) {
                if (!actual) throw Error(key + " absent at " + timer);
                const a = at(o),
                  e = Math.hypot(...actual.map((v, i) => v - a[i]));
                if (!(e < 0.00002))
                  throw Error([key, stage, timer, e, actual, a].join(" "));
                n++;
                max = Math.max(max, e);
              }
              for (const pilot of g.team) {
                const { pos, nose } = s.pilots[pilot.slot];
                test("pilot", pilot, pos);
                const v = [r.yaw, r.rise, -1];
                const e = Math.hypot(
                  ...v.map((x, j) => x / Math.hypot(...v) - nose[j]),
                );
                if (!(e < 0.00001)) throw Error("nose " + [e, timer, nose, v]);
                maxAngle = Math.max(maxAngle, e);
              }
              test("enemy", enemy, s.enemy?.pos);
              test("drop", g.drops[0], s.drop?.pos);
              test("bolt", g.shots[0], s.bolt);
              test("missile", g.shots[1], s.missile);
              test("incoming", g.shots[2], s.incoming);
              frames++;
            }
          }
        if (turns < 20) throw Error("turns inactive");
        return { frames, n, turns, max, maxAngle };
      }, quality),
    );
    assert.deepEqual(errors, []);
  }
} finally {
  await b.close();
}
