export default {
 async fetch(request, env) {
  if (request.method !== 'GET' || new URL(request.url).pathname !== '/') return new Response(null,{status:404});
  try {
   await env.DB.prepare('SELECT 1').first();
   return Response.json({service:'BetOffLife',status:'online',database:'connected',notifications:'pending'},{headers:{'Cache-Control':'no-store'}});
  } catch {
   return Response.json({service:'BetOffLife',status:'error',database:'disconnected'},{status:503,headers:{'Cache-Control':'no-store'}});
  }
 }
};
