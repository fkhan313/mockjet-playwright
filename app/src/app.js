import express from 'express';
import { fileURLToPath } from 'node:url';
import { airports, generateFlights, tierCheckedBags } from './catalog.js';
import { hashPassword, passwordMatches, newToken, tokenHash, safeEqual, confirmationCode } from './security.js';

const ttl = 7200;
const delay = ms => new Promise(r=>setTimeout(r,ms));
const clean = v => String(v??'').trim().slice(0,300);
const safeText = v => clean(v).replace(/[<>"'&]/g,'');
const emailOf = v => clean(v).toLowerCase();
const validRun = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v);
const validEmail = v => /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v) && v.length <= 254;
const validDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const airport = v => airports.some(a=>a.code===v);
const cabins = ['economy','premium','business'];
const err = (res,status,error) => res.status(status).json({error});
const safeUser = ({password_hash,status,test_run,created_at,...u}) => u;
const readCookie = req => req.headers.cookie?.match(/(?:^|;\s*)mockjet_session=([a-f0-9]{64})(?:;|$)/)?.[1];

function findFlight(input) {
  if (!input || !airport(input.from) || !airport(input.to) || input.from===input.to || !validDate(input.date) || !cabins.includes(input.cabin)) return null;
  return generateFlights(input.from,input.to,input.date,input.cabin).find(f=>f.id===input.id) ?? null;
}

export function createApp(db,{secureCookies=false,testApiEnabled=false,testApiToken='',latency=true}={}) {
  if(testApiEnabled && testApiToken.length<24) throw new Error('MOCKJET_TEST_API_TOKEN must contain at least 24 characters when enabled');
  const app=express();
  app.disable('x-powered-by');
  app.use('/api',(req,res,next)=>{
    const started=Date.now();
    res.set('Cache-Control','no-store');
    res.once('finish',()=>console.log(JSON.stringify({event:'api_request',method:req.method,path:req.route?.path??'unmatched',status:res.statusCode,durationMs:Date.now()-started})));
    next();
  },express.json({limit:'128kb'}));
  const pause=ms=>latency?delay(ms):Promise.resolve();
  const cookie={httpOnly:true,secure:secureCookies,sameSite:'lax',path:'/'};
  const session=async req=>{
    const token=readCookie(req);
    if(!token)return null;
    return (await db.query('SELECT u.* FROM users u JOIN sessions s ON u.email=s.email WHERE s.token_hash=$1 AND s.expires_at>$2 AND u.status=\'active\'',[tokenHash(token),Math.floor(Date.now()/1000)])).rows[0]??null;
  };
  const requireUser=async(req,res,next)=>{
    req.user=await session(req);
    if(!req.user)return err(res,401,'Please sign in to view this.');
    next();
  };
  const authorizedTest=req=>testApiEnabled&&safeEqual(req.get('X-MockJet-Test-Token'),testApiToken);
  app.get('/api/health',async(_req,res)=>{
    try{await db.query('SELECT 1');res.json({status:'ok',database:'ok'});}catch{res.status(503).json({status:'unavailable',database:'unavailable'});}
  });
  app.post('/api/login',async(req,res)=>{
    await pause(500);
    const {email,password}=req.body??{};
    const user=(await db.query('SELECT * FROM users WHERE email=$1',[emailOf(email)])).rows[0];
    if(!user||!(await passwordMatches(password,user.password_hash)))return err(res,401,'Incorrect email or password.');
    if(user.status==='locked')return err(res,423,'This account is locked. Contact support to regain access.');
    const token=newToken();
    await db.query('INSERT INTO sessions(token_hash,email,expires_at) VALUES($1,$2,$3)',[tokenHash(token),user.email,Math.floor(Date.now()/1000)+ttl]);
    res.cookie('mockjet_session',token,{...cookie,maxAge:ttl*1000}).json({email:user.email,name:user.name});
  });
  app.post('/api/logout',async(req,res)=>{
    const token=readCookie(req);if(token)await db.query('DELETE FROM sessions WHERE token_hash=$1',[tokenHash(token)]);
    res.clearCookie('mockjet_session',cookie).json({ok:true});
  });
  app.get('/api/airports',async(req,res)=>{
    await pause(250);const term=clean(req.query.q).toLowerCase();
    res.json(term?airports.filter(a=>[a.code,a.city,a.name].some(s=>s.toLowerCase().includes(term))).slice(0,8):[]);
  });
  app.get('/api/flights',async(req,res)=>{
    const {from,to,date,cabin='economy',slow,simulateError}=req.query;
    await pause(slow?3000:700);
    if(simulateError)return err(res,500,'Search service is temporarily unavailable. Please try again.');
    if(!from||!to||!date)return err(res,400,'from, to, and date are required.');
    if(from===to)return err(res,400,'Origin and destination cannot be the same airport.');
    if(!airport(from)||!airport(to)||!validDate(date)||!cabins.includes(cabin))return err(res,400,'Invalid airport, date, or cabin.');
    res.json({flights:generateFlights(from,to,date,cabin),from,to,date});
  });
  app.get('/api/me',async(req,res)=>{const user=await session(req);if(!user)return err(res,401,'Not signed in.');res.json(safeUser(user));});
  app.patch('/api/me',requireUser,async(req,res)=>{
    const body=req.body??{};
    if(body.name!==undefined&&!clean(body.name))return err(res,400,'Full name cannot be empty.');
    const patch={};
    for(const key of ['name','phone','dob','passport'])if(body[key]!==undefined)patch[key]=clean(body[key]);
    if(body.payment!==undefined)patch.payment=body.payment===null?null:{cardName:clean(body.payment?.cardName),last4:clean(body.payment?.last4).slice(-4),expiry:clean(body.payment?.expiry)};
    const keys=Object.keys(patch);
    let user=req.user;
    if(keys.length)user=(await db.query('UPDATE users SET '+keys.map((k,i)=>k+'=$'+(i+1)).join(',')+' WHERE email=$'+(keys.length+1)+' RETURNING *',[...keys.map(k=>patch[k]),req.user.email])).rows[0];
    const {email,name,phone,dob,passport}=user;res.json({email,name,phone,dob,passport});
  });
  app.post('/api/book',async(req,res)=>{
    await pause(900);
    const {outbound,returnFlight,passengers,contact,payment,specialRequests}=req.body??{};
    if(!outbound||!Array.isArray(passengers)||!passengers.length||!contact||!payment)return err(res,400,'Missing required booking information.');
    if(passengers.length>9||passengers.some(p=>!p||!clean(p.name)||!clean(p.passport)))return err(res,400,'Invalid passenger details.');
    if(specialRequests&&String(specialRequests).trim().length>200)return err(res,400,'Special requests must be 200 characters or fewer.');
    if(String(payment.cardNumber||'').replace(/\s/g,'').endsWith('0000'))return err(res,402,'Payment declined. Please use a different card.');
    const out=findFlight(outbound),ret=returnFlight?findFlight(returnFlight):null;
    if(!out||(returnFlight&&!ret)|| (ret&&(ret.from!==out.to||ret.to!==out.from||ret.date<out.date)))return err(res,400,'Invalid flight selection.');
    const user=await session(req);
    const run=user?.test_run??(authorizedTest(req)&&validRun(req.get('X-MockJet-Test-Run'))?req.get('X-MockJet-Test-Run'):null);
    const booking={bookedAt:new Date().toISOString(),bookedBy:user?.email||'guest',status:'confirmed',outbound:out,returnFlight:ret,passengers:passengers.map((p,i)=>({seat:i+1,name:safeText(p.name),passport:safeText(p.passport)})),contact:{email:clean(contact.email),phone:clean(contact.phone)},specialRequests:clean(specialRequests)||null,total:(out.price+(ret?.price||0))*passengers.length,seatAssignment:null,boardingGroup:null};
    const bags=out.cabin==='economy'?tierCheckedBags(user):0;if(bags)booking.tierBenefit={bags,tier:user.tier};
    for(let i=0;i<8;i++){
      booking.confirmationCode=confirmationCode();
      const inserted=await db.query('INSERT INTO bookings(code,email,test_run,booked_at,data) VALUES($1,$2,$3,$4,$5) ON CONFLICT(code) DO NOTHING RETURNING code',[booking.confirmationCode,user?.email??null,run,booking.bookedAt,booking]);
      if(inserted.rowCount)return res.status(200).json(booking);
    }
    return err(res,503,'Unable to reserve a confirmation code. Please retry.');
  });
  app.get('/api/bookings',requireUser,async(req,res)=>{
    const {rows}=await db.query('SELECT data FROM bookings WHERE email=$1 ORDER BY booked_at DESC,code',[req.user.email]);res.json({bookings:rows.map(r=>r.data)});
  });
  app.post('/api/bookings/:code/:action',requireUser,async(req,res)=>{
    const {code,action}=req.params;
    if(!/^[A-Z0-9]{6}$/.test(code)||!['checkin','cancel'].includes(action))return err(res,404,'Not found.');
    const row=(await db.query('SELECT data,version FROM bookings WHERE email=$1 AND code=$2',[req.user.email,code])).rows[0];
    if(!row)return err(res,404,'Booking not found.');
    const b=row.data;
    if(b.status==='cancelled')return err(res,409,action==='cancel'?'This booking is already cancelled.':'This booking has been cancelled and cannot be checked in.');
    if(action==='checkin'&&b.status==='checked-in')return err(res,409,'This booking is already checked in.');
    const next={...b,status:action==='cancel'?'cancelled':'checked-in',seatAssignment:action==='cancel'?null:String(3+Math.floor(Math.random()*30))+'ABCDEF'[Math.floor(Math.random()*6)],boardingGroup:action==='cancel'?null:String(1+Math.floor(Math.random()*5))};
    const changed=await db.query('UPDATE bookings SET data=$1,version=version+1 WHERE email=$2 AND code=$3 AND version=$4 RETURNING code',[next,req.user.email,code,row.version]);
    if(!changed.rowCount)return err(res,409,'Booking changed. Please refresh and try again.');
    await pause(500);res.json(next);
  });

  app.use('/api/test', (req,res,next)=>{
    if(!testApiEnabled)return err(res,404,'Not found.');
    if(!authorizedTest(req))return err(res,403,'Test API access denied.');
    next();
  });
  app.post('/api/test/runs/:runId/users',async(req,res)=>{
    const run=req.params.runId;
    const {tier='basic',status='active',name='Automation User',email,password}=req.body??{};
    if(!validRun(run)||!['basic','regular','silver','gold'].includes(tier)||!['active','locked'].includes(status))return err(res,400,'Invalid run, tier, or account status.');
    const address=email?emailOf(email):`qa-${newToken().slice(0,24)}@mockjet.test`;
    const secret=password??newToken();
    if(!validEmail(address)||typeof secret!=='string'||secret.length<8||secret.length>256||!clean(name))return err(res,400,'Invalid email, password, or name.');
    const result=await db.query('INSERT INTO users(email,password_hash,name,status,tier,test_run) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING email,name,tier,status',[address,await hashPassword(secret),clean(name),status,tier==='regular'?'basic':tier,run]);
    if(!result.rowCount)return err(res,409,'Email already exists.');
    res.status(201).json({...result.rows[0],password:secret,runId:run});
  });
  app.get('/api/test/runs/:runId',async(req,res)=>{
    const run=req.params.runId;if(!validRun(run))return err(res,400,'Invalid run.');
    const users=(await db.query('SELECT email,name,tier,status FROM users WHERE test_run=$1 ORDER BY email',[run])).rows;
    const bookings=(await db.query('SELECT code,email,data FROM bookings WHERE test_run=$1 ORDER BY booked_at,code',[run])).rows;
    res.json({runId:run,users,bookings});
  });
  app.delete('/api/test/runs/:runId',async(req,res)=>{
    const run=req.params.runId;if(!validRun(run))return err(res,400,'Invalid run.');
    const result=db.transaction(()=>{
      const bookings=db.query('DELETE FROM bookings WHERE test_run=$1',[run]);
      const users=db.query('DELETE FROM users WHERE test_run=$1',[run]);
      return {runId:run,deletedUsers:users.rowCount,deletedBookings:bookings.rowCount};
    });
    res.json(result);
  });
  app.use('/api',(_req,res)=>err(res,404,'Not found.'));
  app.use(express.static(fileURLToPath(new URL('../public/',import.meta.url)),{setHeaders(res){res.set('X-Content-Type-Options','nosniff');res.set('Cache-Control','no-cache');}}));
  app.use((_req,res)=>res.status(404).send('Not found'));
  app.use((error,_req,res,_next)=>{
    if(error.type==='entity.parse.failed')return err(res,400,'Invalid JSON.');
    if(error.type==='entity.too.large')return err(res,413,'Request too large.');
    console.error('MockJet request error',error.code??error.name);
    err(res,500,'Unexpected server error.');
  });
  return app;
}
