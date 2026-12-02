import {NextResponse} from 'next/server';
import {z} from 'zod';
export async function POST(request:Request){
 if(process.env.NEXT_PUBLIC_VERCEL_AUTH!=='true')return NextResponse.json({error:'Not available.'},{status:404});
 if(request.headers.get('origin')!==new URL(request.url).origin)return NextResponse.json({error:'Invalid origin.'},{status:403});
 try{
  const body:any=await request.json(),base=new URL(process.env.SUPABASE_GATEWAY_URL!).origin;
  const headers={'Content-Type':'application/json',apikey:process.env.SUPABASE_GATEWAY_ANON_KEY!};
  if(body.action==='request'){
   const email=z.string().email().max(200).parse(body.email);
   const result=await fetch(base+'/auth/v1/recover',{method:'POST',headers,body:JSON.stringify({email}),cache:'no-store'});
   if(result.status===429)return NextResponse.json({error:'Please wait before requesting another email.'},{status:429});
   if(!result.ok&&result.status>=500)return NextResponse.json({error:'Email service unavailable. Please try later.'},{status:503});
   return NextResponse.json({ok:true});
  }
  const input=z.object({action:z.literal('reset'),link:z.string().url().max(8000),password:z.string().min(8).max(128)}).parse(body);
  const link=new URL(input.link);
  if(link.origin!==base||link.pathname!=='/auth/v1/verify'||link.searchParams.get('type')!=='recovery'||!link.searchParams.get('token'))return NextResponse.json({error:'Paste the original password reset link from your email.'},{status:400});
  const verified=await fetch(base+'/auth/v1/verify',{method:'POST',headers,body:JSON.stringify({type:'recovery',token_hash:link.searchParams.get('token')}),cache:'no-store'});
  const session:any=await verified.json();
  if(!verified.ok||!session.access_token)return NextResponse.json({error:'Reset link expired or already used. Request a new email.'},{status:400});
  const updated=await fetch(base+'/auth/v1/user',{method:'PUT',headers:{...headers,Authorization:'Bearer '+session.access_token},body:JSON.stringify({password:input.password}),cache:'no-store'});
  if(!updated.ok)return NextResponse.json({error:'Unable to update password. Request a new reset link and try a different password.'},{status:400});
  const response=NextResponse.json({ok:true});response.headers.set('Cache-Control','no-store');
  response.cookies.set('mfaro_session',session.access_token,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:Math.min(session.expires_in||3600,3600)});
  return response;
 }catch(error){return NextResponse.json({error:error instanceof z.ZodError?'Enter a valid email, reset link and password of at least 8 characters.':'Account service unavailable. Please try again later.'},{status:error instanceof z.ZodError?400:503});}
}
