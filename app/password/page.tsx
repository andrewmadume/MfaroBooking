'use client';
import {useState} from 'react';
import {Brand} from '../components/brand';
import {Field} from '../components/ui';
export default function PasswordRecovery(){
 const [sent,setSent]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function submit(event:React.FormEvent<HTMLFormElement>){event.preventDefault();const form=new FormData(event.currentTarget);setBusy(true);setMessage('');try{
  if(sent&&form.get('password')!==form.get('confirm'))throw Error('Passwords must match.');
  const r=await fetch('/auth/recovery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(sent?{action:'reset',link:form.get('link'),password:form.get('password')}:{action:'request',email:form.get('email')})});const d:any=await r.json();if(!r.ok)throw Error(d.error);if(sent)location.assign('/');else{setSent(true);setMessage('If the account exists, a reset email has been sent.');}
 }catch(e:any){setMessage(e.message)}finally{setBusy(false)}}
 return <main className="portal-shell"><Brand className="portal-brand" priority/><section className="panel portal-panel"><h1>Reset your password</h1><p>{sent?'In your email, copy the address of the Reset password link without opening it. Paste it below and choose a new password.':'Enter your account email to receive a password reset link.'}</p><form className="modal-form" onSubmit={submit}>{sent?<><Field label="Reset link from your email"><input name="link" type="url" autoComplete="off" required/></Field><Field label="New password"><input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required/></Field><Field label="Confirm new password"><input name="confirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} required/></Field></>:<Field label="Email"><input type="email" name="email" autoComplete="email" required/></Field>}{message&&<p role="status">{message}</p>}<button className="btn primary" disabled={busy}>{busy?'Please wait…':sent?'Set password and sign in':'Send reset email'}</button>{sent&&<button className="btn" type="button" onClick={()=>{setSent(false);setMessage('')}}>Request another reset email</button>}<a href="/signin">Back to sign in</a></form></section></main>;
}
