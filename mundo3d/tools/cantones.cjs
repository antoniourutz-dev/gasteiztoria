// Ejecutar contra la compilación local con Playwright. El código de prueba
// se incorpora únicamente a la respuesta que recibe este navegador.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  try {
    const page = await browser.newPage({ serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/world.mjs", async (route) => {
      const response = await route.fetch();
      const body =
        (await response.text()) +
        `
   window.testPaths=()=>{
    const failed=[],profiles=[];
    for(const l of lanes){
     const [x,z]=along(l,l.length/2);
     for(let n=l.first;n<dates.length;n++){
      build(n,{x,z});
      let blocked=false;
      for(let d=2;d<=l.length-2;d+=.14){
       const [X,Z]=along(l,d);
       if(!openAt(X,Z)){blocked=true;break;}
      }
      for(let dir of [1,-1]){
       let d=dir===1?3:l.length-3;
       const [x,z,a]=along(l,d);
       cam={x,z,a:a+(dir<0?PI:0),p:.02,y:1.64};
       climbing={l,d,dir,beat:3};
       for(let j=0;j<1800&&climbing;j++)guideStep(.125);
       const [endX,endZ]=along(l,dir>0?l.length-2:2);
       if(blocked||Math.hypot(endX-cam.x,endZ-cam.z)>.03)failed.push([l.key,n,dir]);
      }
      profiles.push([l.key,n]);
     }
    }
    return {profiles:profiles.length,failed};
   };
   `;
      await route.fulfill({ response, body });
    });
    const url =
      "http://127.0.0.1:" + (process.env.PORT || 8080) + "/3d.html?lang=es&era=1812&canton=soledad";
    await page.goto(url);
    await page.click("#dAction");
    await page.waitForSelector("#laneAction", { timeout: 90000 });
    await page.click("#laneAction");
    await page.click("#laneUp");
    await page.keyboard.down("w");
    await page.waitForTimeout(360);
    await page.keyboard.up("w");
    await page.waitForFunction(
      () => !document.getElementById("laneAction").textContent.includes("Detener"),
    );
    const result = await page.evaluate(() => window.testPaths());
    assert.deepEqual(errors, []);
    assert.deepEqual(result.failed, []);
    assert.equal(result.profiles, 113);
    console.log(result.profiles + " combinaciones de época y cantón, en ambos sentidos.");
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
