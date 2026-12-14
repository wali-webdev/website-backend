const tables={inquiries:'wwd_inquiries',services:'wwd_services',projects:'wwd_projects',settings:'wwd_site_settings',testimonials:'wwd_testimonials',faqs:'wwd_faqs'};
const clean=(v,max=5000)=>String(v??'').trim().slice(0,max);
const slug=v=>clean(v,150).toLowerCase().replace(/[^a-z0-9-]+/g,'-').replace(/^-|-$/g,'');
module.exports=async(req,res)=>{
 const url=process.env.SUPABASE_URL,anon=process.env.SUPABASE_ANON_KEY,allowed=(process.env.ADMIN_EMAIL||'').toLowerCase();
 if(!url||!anon||!allowed)return res.status(503).json({error:'Admin API is not configured'});
 const auth=String(req.headers.authorization||'').replace(/^Bearer\s+/i,'');
 if(!auth)return res.status(401).json({error:'Unauthorized'});
 try{
  const vr=await fetch(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:'Bearer '+auth}});
  if(!vr.ok)return res.status(401).json({error:'Unauthorized'});
  const user=await vr.json();
  if(String(user.email||'').toLowerCase()!==allowed)return res.status(403).json({error:'Admin access required'});
  const headers={apikey:anon,Authorization:'Bearer '+auth,'Content-Type':'application/json'};
  const call=async(path,method='GET',body)=>{const r=await fetch(url+'/rest/v1/'+path,{method,headers:{...headers,Prefer:'return=representation'},...(body?{body:JSON.stringify(body)}:{})});const t=await r.text();if(!r.ok)throw Error(t||'Database request failed');return t?JSON.parse(t):[]};
  if(req.method==='GET'){
   const [inquiries,services,projects,settings,followups,activity,testimonials,faqs]=await Promise.all([
    call('wwd_inquiries?select=*&order=created_at.desc'),
    call('wwd_services?select=*&order=sort_order.asc'),
    call('wwd_projects?select=*&order=created_at.desc'),
    call('wwd_site_settings?id=eq.1&select=*'),
    call('wwd_followups?select=*&order=due_at.asc'),
    call('wwd_activity?select=*&order=created_at.desc&limit=100'),call('wwd_testimonials?select=*&order=sort_order.asc'),call('wwd_faqs?select=*&order=sort_order.asc')
   ]);
   return res.status(200).json({inquiries,services,projects,settings:settings[0]||{},followups,activity,testimonials,faqs});
  }
  const {action,data={},id,entity}=req.body||{};
  if(req.method==='POST'){
   let table,body;
   if(action==='settings'){table=tables.settings;body={brand_name:clean(data.brand_name,120),tagline:clean(data.tagline,180),contact_email:clean(data.contact_email,180),whatsapp_number:clean(data.whatsapp_number,40),hero_title:clean(data.hero_title,220),hero_subtitle:clean(data.hero_subtitle,500),logo_url:clean(data.logo_url,1000),meta_title:clean(data.meta_title,180),meta_description:clean(data.meta_description,320),updated_at:new Date().toISOString()};}
   else if(action==='content'){table=tables.settings;body={about_title:clean(data.about_title,180),about_text:clean(data.about_text,2500),process_title:clean(data.process_title,180),process_steps:Array.isArray(data.process_steps)?data.process_steps:[],updated_at:new Date().toISOString()};}
   else if(action==='service'){table=tables.services;body={title:clean(data.title,120),slug:slug(data.slug||data.title),short_description:clean(data.short_description,300),description:clean(data.description),icon:clean(data.icon,80),starting_price:data.starting_price===''||data.starting_price==null?null:Number(data.starting_price),currency:clean(data.currency||'USD',8),is_active:data.is_active!==false};}
   else if(action==='testimonial'){table='wwd_testimonials';body={client_name:clean(data.client_name,150),role:clean(data.role,180),quote:clean(data.quote,1500),rating:Math.min(5,Math.max(1,Number(data.rating)||5)),is_published:true};}
   else if(action==='faq'){table='wwd_faqs';body={question:clean(data.question,500),answer:clean(data.answer,2500),is_published:true};}
   else if(action==='followup'){table='wwd_followups';body={inquiry_id:data.inquiry_id||null,client_name:clean(data.client_name,150),client_email:clean(data.client_email,180),note:clean(data.note,1000),due_at:data.due_at,status:'pending'};}
   else if(action==='project'){table=tables.projects;body={title:clean(data.title,150),slug:slug(data.slug||data.title),category:clean(data.category,100),description:clean(data.description),image_url:clean(data.image_url,1000),project_url:clean(data.project_url,1000),tech_stack:Array.isArray(data.tech_stack)?data.tech_stack:clean(data.tech_stack).split(',').map(x=>x.trim()).filter(Boolean),is_published:data.is_published!==false,is_featured:!!data.is_featured};}
   else return res.status(400).json({error:'Unknown action'});
   if(action==='settings'||action==='content')await call('wwd_site_settings?id=eq.1','PATCH',body);
   else await call(table,'POST',body);
   await call('wwd_activity','POST',{action:action==='settings'?'Updated site settings':'Created '+action,details:action==='settings'?'Website configuration updated':clean(data.title||data.client_name||'New record',180),entity_type:action});
   return res.status(200).json({ok:true});
  }
  if(req.method==='PATCH'){
   if(!id||!['inquiries','services','projects','followups','testimonials','faqs'].includes(entity))return res.status(400).json({error:'Missing record'});
   let table,body;
   if(entity==='inquiries'){table=tables.inquiries;const allowedStatuses=['new','contacted','in_progress','completed','closed'];if(!allowedStatuses.includes(data.status))return res.status(400).json({error:'Invalid enquiry status'});body={status:data.status,updated_at:new Date().toISOString()};}
   if(entity==='services'){table=tables.services;body={title:clean(data.title,120),slug:slug(data.slug||data.title),short_description:clean(data.short_description,300),description:clean(data.description),icon:clean(data.icon,80),starting_price:data.starting_price===''||data.starting_price==null?null:Number(data.starting_price),currency:clean(data.currency||'USD',8),is_active:data.is_active!==false,updated_at:new Date().toISOString()};}
   if(entity==='testimonials'){table='wwd_testimonials';body={client_name:clean(data.client_name,150),role:clean(data.role,180),quote:clean(data.quote,1500),rating:Math.min(5,Math.max(1,Number(data.rating)||5)),is_published:data.is_published!==false,updated_at:new Date().toISOString()};}
   if(entity==='faqs'){table='wwd_faqs';body={question:clean(data.question,500),answer:clean(data.answer,2500),is_published:data.is_published!==false,updated_at:new Date().toISOString()};}
   if(entity==='followups'){table='wwd_followups';const allowed=['pending','done','cancelled'];if(!allowed.includes(data.status))return res.status(400).json({error:'Invalid follow-up status'});body={status:data.status,updated_at:new Date().toISOString()};}
   if(entity==='projects'){table=tables.projects;body={title:clean(data.title,150),slug:slug(data.slug||data.title),category:clean(data.category,100),description:clean(data.description),image_url:clean(data.image_url,1000),project_url:clean(data.project_url,1000),tech_stack:Array.isArray(data.tech_stack)?data.tech_stack:clean(data.tech_stack).split(',').map(x=>x.trim()).filter(Boolean),is_published:data.is_published!==false,is_featured:!!data.is_featured,updated_at:new Date().toISOString()};}
   await call(table+'?id=eq.'+encodeURIComponent(id),'PATCH',body);
   await call('wwd_activity','POST',{action:'Updated '+entity,details:'Record status or details changed',entity_type:entity,entity_id:String(id)});
   return res.status(200).json({ok:true});
  }
  if(req.method==='DELETE'){
   if(!id||!['services','projects','followups','testimonials','faqs'].includes(entity))return res.status(400).json({error:'Invalid delete request'});
   const target=entity==='followups'?'wwd_followups':entity==='testimonials'?'wwd_testimonials':entity==='faqs'?'wwd_faqs':tables[entity];
   await call(target+'?id=eq.'+encodeURIComponent(id),'DELETE');
   await call('wwd_activity','POST',{action:'Deleted '+entity,details:'A '+entity+' record was deleted',entity_type:entity,entity_id:String(id)});
   return res.status(200).json({ok:true});
  }
  return res.status(405).json({error:'Method not allowed'});
 }catch(e){return res.status(500).json({error:'Admin request failed. Check permissions and required fields.'});}
};