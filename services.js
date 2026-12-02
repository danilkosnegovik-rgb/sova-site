'use strict';
let opener;
function closeService(dialog){dialog.close();document.body.classList.remove('dialog-open');opener?.focus();}
document.querySelectorAll('[data-service-dialog]').forEach(button=>button.addEventListener('click',()=>{const dialog=document.getElementById(button.dataset.serviceDialog);opener=button;dialog.showModal();dialog.scrollTop=0;document.body.classList.add('dialog-open');}));
document.querySelectorAll('.service-dialog').forEach(dialog=>{dialog.querySelector('.dialog-close').addEventListener('click',()=>closeService(dialog));dialog.addEventListener('close',()=>{document.body.classList.remove('dialog-open');opener?.focus();});dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeService(dialog);}});});
const topLink=document.querySelector('.back-to-top');
function updateTopLink(){topLink.hidden=window.scrollY<450;}
window.addEventListener('scroll',updateTopLink,{passive:true});
updateTopLink();
