// The SVG build is served from /dev/ on Pages, or from / on the dev branch.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const base = new URL(process.argv[2] || "http://127.0.0.1:3000/dev/");
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try {
    for (const [width,height] of [[1366,800],[390,844],[844,390]]) {
      const page = await browser.newPage({viewport:{width,height}});
      const errors = [];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("request",r=>{
        if (/\.mp4|move-.*webp|journey\.js/.test(r.url())) errors.push(r.url());
      });
      await page.route("**/*",r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
      await page.goto(base.href);
      const stage=page.locator(".svg-journey.drawn");
      await stage.waitFor({timeout:4000});
      assert.equal(await page.locator("video").count(),0);
      for(const [pct,selector] of [[0,"#interior"],[17,"#box0"],[26,"#seal"],[54,"#shutter"],[80,"#item1"],[89,"#signed"],[100,".story-quote"],[54,"#shutter"],[0,"#item0"]]){
        await stage.evaluate((el,f)=>scrollBy(0,el.getBoundingClientRect().top+
          (el.offsetHeight-el.querySelector(".stage").offsetHeight)*f/100),pct);
        await page.waitForTimeout(1250);
        const el=page.locator(selector);
        assert(await el.isVisible(), selector);
        const bounds=await el.boundingBox();
        assert(bounds.x>=-1 && bounds.x+bounds.width<=width+1,selector);
        assert(bounds.y>=-1 && bounds.y+bounds.height<=height+1,selector);
        if(pct===100) await el.click({trial:true,timeout:1800});
        assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
      }
      assert.deepEqual(errors,[]);
      console.log("Vector scroll, rewind and quote passed",width);
      await page.close();
    }
  } finally { await browser.close(); }
})();
