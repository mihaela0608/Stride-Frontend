const msg=document.getElementById('msg');
document.getElementById('f').addEventListener('submit',async e=>{
  e.preventDefault();
  const btn=e.target.querySelector('button');btn.disabled=true;btn.textContent='Създавам…';
  const res=await api('/api/users/register','POST',{
    firstName:firstName.value.trim(),lastName:lastName.value.trim(),email:email.value.trim(),
    password:password.value,dateOfBirth:dateOfBirth.value,gender:gender.value});
  if(!res.ok){btn.disabled=false;btn.textContent='Създай профил';return showMsg(msg,errorText(res));}
  location.href='login.html?registered=1';
});