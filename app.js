const $=id=>document.getElementById(id)
const money=n=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'})
for(let i=0;i<=50;i++){
 const x=i*10, edge=Math.abs(x-250)/250
 const scale=edge**2*(.45+i%5*.22)
 $('trees').insertAdjacentHTML('beforeend', '<use href="#pine" transform="translate('+x+' '+(275-edge*54)+') scale('+scale+')"/>')
}
let toastTimer
function notifyPhoto(message, error=false){
 clearTimeout(toastTimer)
 $('toast').classList.toggle('error',error)
 $('toast').textContent=message
 toastTimer=setTimeout(()=>{ $('toast').textContent='' },3200)
}
$('photo').onchange=async()=>{
 const file=$('photo').files[0]
 if(!file)return
 const image=new Image()
 const source=URL.createObjectURL(file)
 $('submit').disabled=true
 try{
  image.src=source
  await image.decode()
  if($('photo').files[0]!==file)return
  photo=file
  $('filename').textContent=file.name
  notifyPhoto('Photo added')
 }catch{
  if($('photo').files[0]!==file)return
  $('photo').value=''
  notifyPhoto('Unable to read photo. Choose another image.',true)
 }finally{
  URL.revokeObjectURL(source)
  if(!$('photo').files.length || $('photo').files[0]===file)$('submit').disabled=false
 }
}
let price,url
function setting(id,label,min,max,step,value,slider=true){
 $('controls').insertAdjacentHTML('beforeend','<label class="setting">'+label+'<input required type="number" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>'+(slider?'<input type="range" aria-label="'+label+'" id="'+id+'Range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">':''))
 $(id).inputMode=step===1?'numeric':'decimal'
}
function show(results){
 $('entry').hidden=results
 $('garage').hidden=results
 $('jump').hidden=results || !vehicles.size
 $('results').hidden=!results
 $('step').textContent=results?'Step 2 of 2':'Step 1 of 2'
 $(results?'results':'entry').querySelector('h2').focus()
 window.scrollTo(0,0)
}
$('edit').onclick=()=>show(false)
function displayVehicleImage(image,source,alt=''){
 function placeholder(){
  image.onerror=null
  image.alt=alt ? 'Vehicle illustration' : ''
  image.src='vehicle-placeholder.svg'
 }
 if(!source)return placeholder()
 image.onerror=placeholder
 image.alt=alt
 image.src=source
}
$('details').onsubmit=e=>{
 e.preventDefault()
 saveVehicle()
 explore()
 savePlan()
}
function explore(){
 $('category').textContent=$('tag').value.trim()
 $('category').hidden=!$('category').textContent
 $('nameOut').textContent=$('vehicle').value.trim()
 if(url)URL.revokeObjectURL(url)
 url=photo ? URL.createObjectURL(photo) : null
 $('preview').hidden=false
 displayVehicleImage($('preview'),url,$('nameOut').textContent)
 const next=$('price').valueAsNumber
 if(price!==next){
 price=next
 $('controls').replaceChildren()
 setting('down','Down payment (₹)',0,price,.01,(price*.2).toFixed(2))
 setting('months','Term (months)',1,120,1,36)
 setting('rate','Annual interest (%)',0,60,.01,9)
 setting('fees','Upfront fees (₹)',0,1000000000,.01,0,false)
 const plan=plans.get(active)
 if(plan?.price===price){
  for(const key of ['down','months','rate','fees']){
   $(key).value=plan[key]
   if($(key+'Range'))$(key+'Range').value=plan[key]
  }
 }
 }
 update()
 show(true)
}
$('controls').oninput=({target:t})=>{
 const id=t.id.replace('Range','')
 if(t.type==='range')$(id).value=t.value
 else if($(id+'Range')&&t.validity.valid)$(id+'Range').value=t.value
 update()
 savePlan()
}
function update(){
 const fields=['down','months','rate','fees'].map($)
 if(fields.some(f=>!f.validity.valid)){
 $('liveEmi').textContent=$('emi').textContent='—'
 $('summary').textContent='Check the highlighted amount or term. '+fields.find(f=>!f.validity.valid).validationMessage
 $('terms').replaceChildren()
 return
 }
 const [d,m,r,f]=fields.map(t=>t.valueAsNumber)
 const q=quote(price,d,m,r,f)
 $('liveEmi').textContent=$('emi').textContent=money(q.emi)
 $('summary').innerHTML=[['Cash price',price],['Loan amount',q.principal],['Due upfront incl. charges',d+f],['Total EMIs',q.emi*m],['Total interest',q.interest],['Total cost',q.total]].map(([k,v])=>'<div class="row">'+k+'<strong>'+money(v)+'</strong></div>').join('')
 $('terms').innerHTML=[...new Set([12,24,36,48,60,m])].sort((a,b)=>a-b).map(n=>{
 const a=quote(price,d,n,r,f)
 return '<tr><td>'+n+(n===m?' ✓':'')+'</td><td>'+money(a.emi)+'</td><td>'+money(a.interest)+'</td></tr>'
 }).join('')
}

function moveCaretToEnd(field){
 const end=field.value.length
 if(!end)return
 // Number inputs only support selection ranges while temporarily in text mode.
 field.type='text'
 field.setSelectionRange(end,end)
 field.type='number'
}
let firstPress
document.addEventListener('pointerdown',({target})=>{
 firstPress=target.type==='number' && target!==document.activeElement ? target : null
})
document.addEventListener('keyup',({key,target})=>{
 if(key==='Tab' && target.type==='number')moveCaretToEnd(target)
})
document.addEventListener('click',({target})=>{
 if(target===firstPress && target===document.activeElement)moveCaretToEnd(target)
 firstPress=null
})
