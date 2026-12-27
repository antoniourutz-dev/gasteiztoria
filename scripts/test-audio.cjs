// Exercise all three resolvers without contacting Storage or handling private audio.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'gasteiz-audio-'));
async function check() {
  execFileSync('python3', ['-c', "import sys; sys.path.insert(0,'scripts'); from pathlib import Path; from build_front import publish_catalogue; publish_catalogue(Path(sys.argv[1]))", temp]);
  const load = name => import(path.join(temp, 'podcast', name+'.mjs'));
  const {default: episodes, specials} = await load('catalogue');
  const {voiceURL: podcast} = await load('voice');
  const {voiceURL: story} = await load('special-voice');
  const {voiceURL: tour} = await import('../mundo3d/web/src/voice.mjs');
  const manifest = read('editorial/audio.json');
  const clips = [];
  for (const id of ['almendra','defensa']) {
    const route = read('mundo3d/web/data/'+id+'.json');
    for (const stop of [route.presentacion, ...route.paradas])
      clips.push(id+'/'+path.basename(stop.audio));
  }
  for(const route of read('mundo3d/web/data/tours.json'))
    for(const stop of route.stops) clips.push('freetours/'+route.id+'/'+stop.clip+'.mp3');
  assert.equal(episodes.length,32);
  const baskonia = episodes.find(e=>e.id===32);
  assert.equal(baskonia.title,'Carácter Baskonia — Historia del Baskonia');
  assert.ok(baskonia.eu.includes('Baskoniaren historia'));
  assert.equal(baskonia.duration,519);
  assert.match(manifest.episodes['episodes/32.mp3'], /^freetours\/web-v1\/episodes-32-[a-f0-9]{10}\.mp3$/);
  const glorioso = episodes.find(e=>e.id===31);
  assert.ok(glorioso.places.includes('estadio-mendizorrotza'));
  assert.ok(glorioso.title.includes('El Glorioso') && glorioso.eu.includes('Alavesen'));
  assert.equal(specials.length,2);
  assert.equal(clips.length,28);
  assert.ok([...episodes,...specials].every(e=>e.available && e.eu && e.duration>0));
  for (const [name, values] of Object.entries({topic:manifest.topics,eras:manifest.eras})) {
    for(const [key, labels] of Object.entries(values)){
      assert.ok(labels.es && labels.eu);
      assert.ok(episodes.some(e => name==='topic' ? e.topic===key : e.eras.includes(key)));
    }
  }
  const requested = new Set();
  global.fetch = async url => {
    const link = new URL(url).pathname.split('/storage/v1')[1];
    assert.ok(!requested.has(link), 'Reused clip: '+link);
    requested.add(link);
    return {ok:true,json:async()=>({signedURL:link+'?test'})};
  };
  for (const key of clips) {
    await assert.rejects(podcast(key));
    await assert.rejects(story(key));
    assert.match(await tour(key), /web-v1\/(almendra|defensa|freetours)-/);
  }
  for (const e of episodes) {
    const key = 'episodes/'+String(e.id).padStart(2,'0')+'.mp3';
    await assert.rejects(tour(key));
    await assert.rejects(story(key));
    assert.equal(e.available, Boolean(manifest.episodes[key]));
    if (e.available) assert.ok((await podcast(key)).endsWith(manifest.episodes[key]+'?test'));
    else await assert.rejects(podcast(key));
  }
  for (const s of specials) {
    await assert.rejects(tour(s.id));
    await assert.rejects(podcast(s.id));
    const file = manifest.specials.find(x=>x.id===s.id).path;
    assert.equal(s.available, Boolean(file));
    if (s.available) assert.ok((await story(s.id)).endsWith(file+'?test'));
    else await assert.rejects(story(s.id));
  }
  assert.equal(requested.size, clips.length+[...episodes,...specials].filter(r=>r.available).length);
  console.log('Audio collections OK · 32 episodes, 2 specials, 28 stops');
}
check().finally(()=>fs.rmSync(temp,{recursive:true,force:true})).catch(e=>{console.error(e);process.exitCode=1;});
