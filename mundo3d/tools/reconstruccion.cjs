// Se ejecuta sobre el servidor de desarrollo. Las sondas solo existen durante la prueba.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const p = await browser.newPage({
      serviceWorkers: "block",
      viewport: { width: 1160, height: 808 },
    });
    p.setDefaultTimeout(105000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("**/world.mjs", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          (await response.text()) +
          `
 window.testSurvey=()=>{
   const saved={...player},savedYear=epoch;
   let high=0,count=0,poses=0;
   function check(label){
     if(!ptr || ptr%17 || ptr>arr.length)throw Error("Capacidad "+label);
     for(let i=0;i<ptr;i+=17)for(let k=0;k<15;k++)
       if(!Number.isFinite(arr[i+k])||abs(arr[i+k])>250)throw Error("Vértice "+label);
     high=max(high,ptr/17);
   }
   for(const u of geo.U){
     if(!u.manual&&!u.study)throw Error("Sin lectura "+u.id);
     prepareFront(u,false);check(u.id);count++;
   }
   for(epoch=0;epoch<dates.length;epoch++){
     for(let id=0;id<6;id++){
       ptr=0;
       Object.assign(player,{persona:id,phase:(epoch+.35*id)*.67,pace:id%3*.5,run:id%3===2?1:0,wave:id%3===0?.73:0});
       costume(1.93,{x:0,z:0,preview:true});
       check(epoch+"/"+id);poses++;
     }
   }
   for(const speed of [0,.5,1]) for(const slope of [-.25,0,.25]){
     const stride=strideLength(speed,slope);
     const z=u=>capturedStep(u*ring,1,stride,1,speed,slope,capturedPose(u*ring,speed)).z;
     for(let k=0;k<96;k++){
       const phase=ring*k/96,pose=capturedPose(phase,speed);
       if(pose.length!==27||pose.some(v=>!Number.isFinite(v)))throw Error('Datos de captura');
       for(let s of [-1,1]){
         const step=capturedStep(phase,s,stride,1,speed,slope,pose);
         if(step.lift<0||!Number.isFinite(step.lift)||s*step.lateral<=0)throw Error('Tobillo');
       }
     }
     if(Math.max(...capturedPose(0,speed).map((v,i)=>abs(v-capturedPose(ring,speed)[i])))>1e-5)throw Error('Cierre del ciclo');
     if(abs(z(.05)-z(.3)-stride*.25)>1e-5)throw Error("Deslizamiento");
   }
   Object.assign(player,saved);build(savedYear,cam);
   return {count,poses,high};
 };
 window.testEntry=()=>property(geo.U.findIndex(u=>u.id===67843));
 `,
      });
    });
    await p.goto(
      "http://127.0.0.1:" + (process.env.PORT || 8080) + "/3d.html?lang=es&foto=correria-14",
    );
    await p.click("#dVisit");
    await p.waitForSelector("#wBoot", { state: "hidden" });
    await p.waitForSelector("#street");
    const result = await p.evaluate(() => testSurvey());
    console.log(result);
    assert.equal(result.count, 817);
    assert.equal(result.poses, 96);
    await p.evaluate(() => testEntry());
    await p.click("#plotSheets");
    await p.waitForFunction(() => document.querySelector("#sheetSource").textContent.includes("IGN"));
    await p.selectOption("#oldSheet", "1");
    await p.selectOption("#newSheet", "2");
    await p.waitForFunction(() => document.querySelector("#sheetSource").textContent.includes("1932"));
    assert.doesNotMatch(await p.innerText("#sheetSource"), /sin imagen/);
    await p.click("#plotBack");
    await p.click("#periodSource");
    await p.click("#photoHere");
    await p.click("#roleKey");
    for (let i of [1, 2, 3, 0]) {
      await p.click("#pose" + i);
      await p.waitForTimeout(330);
      assert.equal(await p.getAttribute("#pose" + i, "aria-pressed"), "true");
    }
    await p.click("#goPlay");
    await p.waitForSelector("#street");
    assert.deepEqual(errors, []);
    console.log("Comprobación de planos, fotografía y movimientos completada.");
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
