const base=()=>process.env.SUPABASE_URL,key=()=>process.env.SUPABASE_ANON_KEY;
module.exports=async(req,res)=>{
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 if(!base()||!key())return res.status(503).json({error:'Public content is not configured'});
 const headers={apikey:key(),Authorization:'Bearer '+key()};
 try{
  const paths=['wwd_site_settings?id=eq.1&select=*','wwd_services?is_active=eq.true&select=*&order=sort_order.asc','wwd_projects?is_published=eq.true&select=*&order=sort_order.asc','wwd_testimonials?is_published=eq.true&select=*&order=sort_order.asc','wwd_faqs?is_published=eq.true&select=*&order=sort_order.asc'];
  const responses=await Promise.all(paths.map(path=>fetch(base()+'/rest/v1/'+path,{headers})));
  if(responses.some(response=>!response.ok))throw Error('Could not load public content');
  const [settings,services,projects,testimonials,faqs]=await Promise.all(responses.map(response=>response.json()));
  res.setHeader('Cache-Control','s-maxage=30, stale-while-revalidate=120');
  return res.status(200).json({settings:settings[0]||null,services,projects,testimonials,faqs});
 }catch(error){return res.status(500).json({error:'Unable to load site content'});}
};