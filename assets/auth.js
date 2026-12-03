
const AUTH_TOKEN_KEY='eliteMilesAuthToken', AUTH_USER_KEY='eliteMilesAuthUser';
function authToken(){return localStorage.getItem(AUTH_TOKEN_KEY)||''}
function authHeaders(){const t=authToken();return t?{Authorization:'Bearer '+t}:{}}
function setAuth(data){localStorage.setItem(AUTH_TOKEN_KEY,data.token);localStorage.setItem(AUTH_USER_KEY,JSON.stringify(data.user));}
function clearAuth(){localStorage.removeItem(AUTH_TOKEN_KEY);localStorage.removeItem(AUTH_USER_KEY);}
function authUser(){try{return JSON.parse(localStorage.getItem(AUTH_USER_KEY)||'null')}catch{return null}}
function showAuthError(message){const el=document.querySelector('#authError');if(el){el.textContent=message;el.style.display='block'}else if(typeof toast==='function')toast(message)}
async function authRequest(path,body){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw new Error(data.error||'Request failed');return data}
document.addEventListener('DOMContentLoaded',()=>{
  const nav=document.querySelector('.nav');
  if(nav){const old=nav.querySelector('.nav-user');if(old)old.remove();const user=authUser();const slot=document.createElement('div');slot.className='nav-user';slot.innerHTML=user?`Hi, ${escapeAuth(user.name)} · <a href="../auth/signout.html" style="color:var(--red)">Sign out</a>`:`<a href="../auth/signin.html" style="color:var(--red)">Sign in</a> · <a href="../auth/signup.html" style="color:var(--red)">Sign up</a>`;nav.append(slot)}
  const signup=document.querySelector('#signupForm');
  signup?.addEventListener('submit',async e=>{e.preventDefault();const button=signup.querySelector('button[type=submit]');button.disabled=true;try{const data=await authRequest('/api/auth/signup',{name:signup.name.value.trim(),email:signup.email.value.trim(),password:signup.password.value});setAuth(data);location.href='../1-home-search/index.html'}catch(err){showAuthError(err.message)}finally{button.disabled=false}});
  const signin=document.querySelector('#signinForm');
  signin?.addEventListener('submit',async e=>{e.preventDefault();const button=signin.querySelector('button[type=submit]');button.disabled=true;try{const data=await authRequest('/api/auth/signin',{email:signin.email.value.trim(),password:signin.password.value});setAuth(data);location.href='../1-home-search/index.html'}catch(err){showAuthError(err.message)}finally{button.disabled=false}});
  if(document.querySelector('#signoutStatus')){(async()=>{try{if(authToken())await fetch('/api/auth/signout',{method:'POST',headers:authHeaders()})}catch(err){console.warn('Sign-out request failed',err)}finally{clearAuth();document.querySelector('#signoutStatus').innerHTML='<div class="auth-success"><strong>You are signed out.</strong><br>Your Elite Miles session has ended.</div><p style="margin-top:18px"><a class="btn" href="signin.html">Sign in again</a> <a class="btn secondary" href="../1-home-search/index.html">Back to home</a></p>'}})()}
});
function escapeAuth(value){return String(value||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
