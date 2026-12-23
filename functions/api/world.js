const out=(o,status=200)=>Response.json(o,{status});
export async function world({request,env}){
  if(!env.DB||!env.APP_PASSCODE)return out({error:'Portals need the database. Finish the D1 setup.'},503);
  if(request.headers.get('x-passcode')!==encodeURIComponent(env.APP_PASSCODE))return out({error:'Enter your invite passcode under System.'},401);
  try{
    const raw=await request.text();if(raw.length>4000)return out({error:'Too long.'},413);const b=JSON.parse(raw),db=env.DB,w=Number(b.world);
    if(typeof b.key!=='string'||b.key.length<20||!Number.isInteger(w)||w<0||w>6)return out({error:'Bad request.'},400);
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.key));
    const me=[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24);
    await db.batch([db.prepare('CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,world INT,parent INT,author TEXT,name TEXT,avatar TEXT,body TEXT,at INT)'),db.prepare('CREATE TABLE IF NOT EXISTS reports(post INT,author TEXT,UNIQUE(post,author))')]);
    if(b.act==='post'){
      const text=String(b.body||'').trim().slice(0,500);
      if(!text)return out({error:'Write something first.'},400);
      const last=await db.prepare('SELECT MAX(at) t FROM posts WHERE author=?').bind(me).first();
      if(Date.now()-(last?.t||0)<20000)return out({error:'Wait a few seconds before posting again.'},429);
      await db.prepare('INSERT INTO posts(world,parent,author,name,avatar,body,at) VALUES(?,?,?,?,?,?,?)').bind(w,Number(b.parent)||0,me,String(b.name).slice(0,24),String(b.avatar).slice(0,8),text,Date.now()).run();
    }
    if(b.act==='report')await db.prepare('INSERT OR IGNORE INTO reports VALUES(?,?)').bind(Number(b.id),me).run();
    if(b.act==='delete')await db.prepare('DELETE FROM posts WHERE id=? AND author=?').bind(Number(b.id),me).run();
    const {results}=await db.prepare('SELECT * FROM posts p WHERE world=?1 AND (SELECT COUNT(*) FROM reports r WHERE r.post=p.id)<2 AND NOT EXISTS(SELECT 1 FROM reports r WHERE r.post=p.id AND r.author=?2) ORDER BY id DESC LIMIT 100').bind(w,me).all();
    return out({posts:results.map(p=>({...p,mine:p.author===me}))});
  }catch{return out({error:'The portal is unstable. Try again.'},500)}
}
