const msg=document.getElementById('msg');
if(new URLSearchParams(location.search).has('registered')) showMsg(msg,'Регистрацията е готова. Влез с новия си профил.',true);
document.getElementById('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Влизам…';
  const res=await api('/api/auth/login','POST',{email:email.value,password:password.value},true);
  if(!res.ok){btn.disabled=false;btn.textContent='Влез';return showMsg(msg,errorText(res));}
  const me=await loadMe();
  location.href=me&&me.hasRunnerProfile?'dashboard.html':'profile.html';
});