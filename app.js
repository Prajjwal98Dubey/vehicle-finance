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
const isAmount=field=>field.id==='price'||field.id==='down'
function numericValue(field){
 return isAmount(field) ? Number(field.value.replaceAll(',','')) : field.valueAsNumber
}
function formatAmount(field){
 const raw=field.value.replaceAll(',','')
 const minimum=field.id==='price'?1:0
 const maximum=field.id==='price'?1000000000:price
 field.setCustomValidity('')
 if(!raw && !field.value)return
 if(!/^(?:\d+\.?\d*|\.\d+)$/.test(raw) || (raw.split('.')[1]?.length||0)>2){
  field.setCustomValidity('Enter a rupee amount with at most two decimal places.')
  return
 }
 if(Number(raw)<minimum || Number(raw)>maximum){
  field.setCustomValidity('Enter an amount from '+money(minimum)+' to '+money(maximum)+'.')
 }
 const offset=field.value.slice(0,field.selectionStart).replaceAll(',','').length
 const [whole,fraction]=raw.split('.')
 const grouped=whole.replace(/\B(?=(?:\d{2})*\d{3}$)/g,',')
 const formatted=grouped+(fraction===undefined?'':'.'+fraction)
 if(formatted===field.value)return
 field.value=formatted
 let caret=0
 for(let count=0;count<offset;caret++)if(formatted[caret]!==',')count++
 field.setSelectionRange(caret,caret)
}
$('price').oninput=()=>formatAmount($('price'))
function setting(id,label,min,max,step,value){
 $('controls').insertAdjacentHTML('beforeend','<label class="setting">'+label+'<input required type="number" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>'+'<input type="range" aria-label="'+label+'" id="'+id+'Range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">')
 $(id).inputMode=step===1?'numeric':'decimal'
 if(id==='down')$(id).type='text'
 enableSlideOnly($(id+'Range'))
}

function enableSlideOnly(range){
 // Keep the native range for keyboard and assistive technology.
 const track=document.createElement('div')
 track.className='slider'
 range.before(track)
 track.append(range)
 let drag
 track.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0 || drag)return
  e.preventDefault()
  range.focus({preventScroll:true})
  track.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,value:range.valueAsNumber}
 }
 track.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const dx=e.clientX-drag.x
  if(!drag.started){
   if(Math.abs(dx)<6 || Math.abs(dx)<=Math.abs(e.clientY-drag.y))return
   drag.started=true
  }
  // Use displacement so starting away from the thumb never jumps the value.
  const travel=Math.max(1,range.clientWidth-16)
  const before=range.value
  range.value=drag.value+dx/travel*(range.max-range.min)
  if(before!==range.value)range.dispatchEvent(new Event('input',{bubbles:true}))
 }
 track.onlostpointercapture=track.onpointercancel=track.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return
  if(range.valueAsNumber!==drag.value)range.dispatchEvent(new Event('change',{bubbles:true}))
  drag=null
 }
}
function show(results){
 rememberView(results)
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
 const next=numericValue($('price'))
 if(price!==next){
 price=next
 $('controls').replaceChildren()
 setting('down','Down payment (₹)',0,price,.01,(price*.2).toFixed(2))
 setting('months','Term (months)',1,120,1,36)
 setting('rate','Annual interest (%)',0,60,.01,9)
 const plan=plans.get(active)
 if(plan?.price===price){
  for(const key of ['down','months','rate']){
   $(key).value=plan[key]
   if($(key+'Range'))$(key+'Range').value=plan[key]
  }
 }
 }
 formatAmount($('down'))
 update()
 show(true)
}
$('controls').oninput=({target:t})=>{
 const id=t.id.replace('Range','')
 const field=$(id)
 if(t.type==='range')field.value=t.value
 if(isAmount(field))formatAmount(field)
 if(t===field&&field.validity.valid)$(id+'Range').value=numericValue(field)
 update()
 savePlan()
}
function update(){
 const fields=['down','months','rate'].map($)
 if(fields.some(f=>!f.validity.valid)){
 $('liveEmi').textContent=$('emi').textContent='—'
 $('summary').textContent='Check the highlighted amount or term. '+fields.find(f=>!f.validity.valid).validationMessage
 $('terms').replaceChildren()
 return
 }
 const [d,m,r]=fields.map(numericValue)
 const q=quote(price,d,m,r)
 $('liveEmi').textContent=$('emi').textContent=money(q.emi)
 $('summary').innerHTML=[['Cash price',price],['Loan amount',q.principal],['Down payment',d],['Total EMIs',q.emi*m],['Total interest',q.interest],['Total cost',q.total]].map(([k,v])=>'<div class="row">'+k+'<strong>'+money(v)+'</strong></div>').join('')
 $('terms').innerHTML=[...new Set([12,24,36,48,60,m])].sort((a,b)=>a-b).map(n=>{
 const a=quote(price,d,n,r)
 return '<tr><td>'+n+(n===m?' ✓':'')+'</td><td>'+money(a.emi)+'</td><td>'+money(a.interest)+'</td></tr>'
 }).join('')
}

function moveCaretToEnd(field){
 const end=field.value.length
 if(!end)return
 if(isAmount(field))return field.setSelectionRange(end,end)
 // Number inputs only support selection ranges while temporarily in text mode.
 field.type='text'
 field.setSelectionRange(end,end)
 field.type='number'
}
let firstPress
document.addEventListener('pointerdown',({target})=>{
 firstPress=(target.type==='number'||isAmount(target)) && target!==document.activeElement ? target : null
})
document.addEventListener('keyup',({key,target})=>{
 if(key==='Tab' && (target.type==='number'||isAmount(target)))moveCaretToEnd(target)
})
document.addEventListener('click',({target})=>{
 if(target===firstPress && target===document.activeElement)moveCaretToEnd(target)
 firstPress=null
})
