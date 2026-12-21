const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const form = document.querySelector('form')
const money = n => '₹' + n.toLocaleString('en-IN')
const stages = ['Draft','In review','Approved','Posted']
let seed, bill, days, key
function calculate(e){
  const basic = Math.round(e.basic * e.days / days)
  const da = Math.round(basic * .5), hra = Math.round(basic * .1)
  const pf = Math.round((basic + da) * .1)
  const gross = basic + da + hra
  const deductions = pf + e.tax + e.other
  return {basic,da,hra,gross,pf,tax:e.tax,other:e.other,deductions,net:gross-deductions}
}
function load(){
  if(!$('month').value || !$('month').checkValidity()) $('month').value='2026-12'
  key='paybill-v1-'+$('office').value+'-'+$('month').value
  days=new Date(...$('month').value.split('-').map(Number),0).getDate()
  bill=JSON.parse(localStorage.getItem(key)) || {stage:0,staff:seed.filter(e=>e.office===$('office').value).map(e=>({...e,days}))}
  $('search').value=''
  render()
}
function persist(){
  localStorage.setItem(key,JSON.stringify(bill))
  render()
}
function render(){
  const {stage,staff}=bill
  const totals=[0,0,0]
  const q=$('search').value.trim().toLowerCase()
  $('rows').replaceChildren()
  for(const e of staff){
    const p=calculate(e)
    totals[0]+=p.gross
    totals[1]+=p.deductions
    totals[2]+=p.net
    if(!('E'+e.id+' '+e.name).toLowerCase().includes(q))continue
    const tr=$('rows').insertRow()
    const name=tr.insertCell()
    const id=document.createElement('small')
    id.textContent='E'+e.id
    name.append(id,e.name)
    for(const v of [e.days+'/'+days,...[p.basic,p.da+p.hra,p.deductions,p.net].map(money)])tr.insertCell().textContent=v
    const actions=tr.insertCell()
    function action(label,fn){
      const button=document.createElement('button')
      button.textContent=label
      button.onclick=fn
      actions.append(button)
    }
    if(!stage)action('Edit',()=>edit(e))
    action('Payslip',()=>slip(e))
  }
  if(!$('rows').children.length)$('rows').innerHTML='<tr><td colspan="7">No employees match your search.</td></tr>'
  $('summary').innerHTML=['Gross pay','Total deductions','Net payable'].map((s,i)=>'<div>'+s+'<b>'+money(totals[i])+'</b></div>').join('')
  $('statusLabel').textContent=stages[stage]+' · '+staff.length+' employees'
  $('hint').textContent=['Edit pay or preview a slip','Review slips before approval','Ready to post','Register locked'][stage]
  $('next').textContent=['Submit for review','Approve bill','Post bill',''][stage]
  $('next').hidden=stage===3
  $('add').hidden=stage!==0
  $('back').hidden=stage!==1 && stage!==2
}
function edit(person){
  const e=person || {name:'',days,basic:35000,tax:0,other:0,id:Math.max(...bill.staff.map(x=>x.id),seed.length)+1}
  $('content').innerHTML='<h2>'+(person?'Edit':'Add')+' employee</h2><label>Name<input name="employee" maxlength="55" required></label>'+
    [['basic','Monthly basic'],['days','Paid days'],['tax','Income tax'],['other','Other deductions']].map(([k,label])=>'<label>'+label+'<input type="number" required name="'+k+'" min="'+(k==='basic'?1:0)+'" max="'+(k==='days'?days:9999999)+'" value="'+e[k]+'"></label>').join('')+'<output></output>'
  form.elements.employee.value=e.name
  $('save').textContent='Save employee'
  function preview(){
    const data=new FormData(form)
    const updated={...e,name:data.get('employee').trim()}
    for(const k of ['basic','days','tax','other'])updated[k]=Number(data.get(k))
    const p=calculate(updated)
    $('save').disabled=!/^\p{L}/u.test(updated.name)||p.net<0
    form.querySelector('output').textContent=!/^\p{L}/u.test(updated.name)?'Start the name with a letter':p.net<0?'Deductions exceed gross pay':'Net pay '+money(p.net)
    return updated
  }
  form.oninput=preview
  preview()
  form.onsubmit=event=>{
    event.preventDefault()
    const updated=preview()
    if($('save').disabled)return
    if(person)Object.assign(person,updated)
    else bill.staff.push(updated)
    $('search').value=''
    persist()
    dialog.close()
  }
  dialog.showModal()
}
function slip(e){
  const labels=['Basic earned','Dearness allowance','Housing allowance','Gross pay','Provident fund','Income tax','Other deductions','Total deductions','Net pay']
  $('content').innerHTML='<small>'+stages[bill.stage]+' / '+$('month').value+' / '+$('office').value+'</small><h2></h2>Employee E'+e.id+' · '+e.days+' paid days'+Object.values(calculate(e)).map((v,i)=>'<p>'+labels[i]+'<b>'+money(v)+'</b></p>').join('')+'Sample payslip · For demonstration only'
  form.querySelector('h2').textContent=e.name
  $('save').disabled=false
  $('save').textContent='Print / PDF'
  form.onsubmit=event=>{event.preventDefault();window.print()}
  dialog.showModal()
}
$('closeBtn').onclick=()=>dialog.close()
$('csv').onclick=()=>{
  const records=bill.staff.map(e=>[stages[bill.stage],e.id,e.name,e.days,...Object.values(calculate(e))])
  const csv='Status,ID,Name,Days,Basic,DA,HRA,Gross,PF,Tax,Other,Deductions,Net\r\n'+records.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  a.download=key+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
fetch('./staff.json').then(r=>r.json()).then(data=>{
  seed=data
  load()
  $('office').onchange=$('month').onchange=load
  $('search').oninput=render
  $('add').onclick=()=>edit()
  $('next').onclick=()=>{if(bill.stage===2&&!confirm('Post and lock this sample register?'))return;bill.stage++;persist()}
  $('back').onclick=()=>{bill.stage=0;persist()}
  $('reset').onclick=()=>{if(confirm('Reset just this office and month to the sample data?')){localStorage.removeItem(key);load()}}
}).catch(()=>{$('hint').textContent='Unable to open sample data. Check browser storage and reload.'})
