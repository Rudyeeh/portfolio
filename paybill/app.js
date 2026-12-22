const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const form = document.querySelector('form')
const money = n => '₹' + n.toLocaleString('en-IN')
const stages = ['Draft','In review','Approved','Posted']
let seed, bill, days, key, mode=0
const modules=['Monthly paybill','Holiday pay','DA difference','Reward bill','GPF withdrawal','Travel allowance','Leave encashment','Leave travel concession','Election duty','Supplementary bill','Bank statement','Pay variation','Income tax']
const earnings={medical:'Medical',transport:'Transport',washing:'Washing',special:'Special pay',cycle:'Cycle',extraHra:'Additional HRA',cla:'City allowance'}
const govt={pt:'Professional tax',insurance:'Insurance',gpf:'GPF advance',hba:'House building advance',mca:'Motor car advance',misc:'Other government recovery'}
const nongov={welfare:'Welfare fund',loan:'Society loan',rd:'Recurring deposit',accident:'Accident insurance',premium:'Medical premium'}
const sum=(e,items)=>Object.keys(items).reduce((a,k)=>a+(e[k]||0),0)
const report=()=>mode>=10
function switchTo(i){
  mode=i
  document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  $('heading').textContent=modules[i]
  $('rates').hidden=i!==0
  load()
}
function fields(e){
  switch(mode){
    case 1:return {holidays:'Holiday days',rate:'Daily rate (0 for prorated pay)',tax:'Tax on holiday pay'}
    case 2:return {oldDA:'Previous DA amount',newDA:'Revised DA amount',tax:'Tax on arrears'}
    case 3:return {reward:'Reward amount',tax:'Tax'}
    case 4:return {balance:'GPF balance',withdrawal:'Requested withdrawal'}
    case 5:return {fare:'Travel fare',daily:'Daily allowance',lodging:'Accommodation',advance:'Advance paid'}
    case 6:return {leave:'Leave days',tax:'Tax'}
    case 7:return {fare:'Eligible fare',advance:'Advance paid'}
    case 8:return {duty:'Duty days',rate:'Daily rate',advance:'Advance paid'}
    case 9:return {daDue:'DA arrears',hraDue:'Housing arrears',travelDue:'Transport arrears',tax:'Tax'}
  }
  return {basic:'Monthly basic',grade:'Grade pay',days:'Paid days',daRate:'DA %',hraRate:'HRA %',...earnings,food:'Food advance',festival:'Festival advance',tax:'Income tax',...govt,other:'Other deductions',...nongov}
}
function defaults(e){
  return {...Object.fromEntries(Object.keys(fields(e)).map(k=>[k,0])),daRate:50,hraRate:10,...e,...(mode&&!report()?{tax:0,other:0,holidays:1,oldDA:Math.round(e.basic*.5),newDA:Math.round(e.basic*.53),balance:e.basic*3,duty:1,rate:mode===8?650:0}: {})}
}
function calculate(e){
  const basic = Math.round(e.basic * e.days / days)
  const grade=Math.round((e.grade||0)*e.days/days)
  const da=Math.round((basic+grade)*(e.daRate??50)/100)
  const hra=Math.round((basic+grade)*(e.hraRate??10)/100)
  const pf=Math.round((basic+grade+da)*.1)
  if(mode && !report()){
    const gross=[0,e.rate?e.rate*e.holidays:Math.floor((e.basic+Math.round(e.basic*.5))*e.holidays/days),
      e.newDA-e.oldDA,e.reward,e.withdrawal,e.fare+e.daily+e.lodging,
      Math.round(e.basic*1.5*e.leave/30),e.fare,e.duty*e.rate,e.daDue+e.hraDue+e.travelDue][mode]
    const deductions=e.tax+(e.advance||0)
    return {gross,deductions,net:gross-deductions}
  }
  const extras=sum(e,earnings)
  const advances=(e.food||0)+(e.festival||0)
  const gross=basic+grade+da+hra+extras-advances
  const government=pf+e.tax+sum(e,govt)
  const nonGovernment=e.other+sum(e,nongov)
  const deductions=government+nonGovernment
  return {basic,grade,da,hra,extras,advances,gross,pf,tax:e.tax,government,nonGovernment,deductions,net:gross-deductions}
}
function previousNet(e){
  const d=new Date($('month').value+'-01T00:00:00Z')
  d.setUTCMonth(d.getUTCMonth()-1)
  const previous=JSON.parse(localStorage.getItem(key.slice(0,-7)+d.toISOString().slice(0,7)))
  const record=previous?.staff.find(x=>x.id===e.id)
  if(!record)return null
  const oldDays=days
  days=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()
  const net=calculate(record).net
  days=oldDays
  return net
}
function load(){
  if(!$('month').value || !$('month').checkValidity()) $('month').value='2026-12'
  key='paybill-v1-'+$('office').value+'-'+$('month').value
  days=new Date(...$('month').value.split('-').map(Number),0).getDate()
  const base=JSON.parse(localStorage.getItem(key)) || {stage:0,staff:seed.filter(e=>e.office===$('office').value).map(e=>({...e,days}))}
  if(mode&&!report())key+='-'+mode
  bill=mode&&!report()?JSON.parse(localStorage.getItem(key))||{stage:0,staff:base.staff.map(defaults)}:base
  $('search').value=''
  render()
}
function persist(){
  localStorage.setItem(key,JSON.stringify(bill))
  render()
}
function render(){
  const {stage,staff}=bill
  const headings=[
    ['Days','Basic earned','Allowances','Deductions','Net pay'],
    ['Gross','Deductions','Net pay'],
    ['Account reference','Net transfer'],
    ['Previous month','Current month','Change'],
    ['Gross','Tax withheld','Net pay']
  ][report()?mode-8:mode?1:0]
  $('columns').innerHTML='<tr>'+['Employee',...headings,'Actions'].map(x=>'<th>'+x+'</th>').join('')+'</tr>'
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
    const prev=mode===11?previousNet(e):null
    const cells=mode===10?['DEMO-'+e.id,money(p.net)]:
      mode===11?[prev===null?'No saved bill':money(prev),money(p.net),prev===null?'—':money(p.net-prev)]:
      mode===12?[p.gross,p.tax,p.net].map(money):
      mode?[p.gross,p.deductions,p.net].map(money):
      [e.days+'/'+days,...[p.basic+p.grade,p.da+p.hra+p.extras-p.advances,p.deductions,p.net].map(money)]
    for(const v of cells)tr.insertCell().textContent=v
    const actions=tr.insertCell()
    function action(label,fn){
      const button=document.createElement('button')
      button.textContent=label
      button.onclick=fn
      actions.append(button)
    }
    if(!stage&&!report())action('Edit',()=>edit(e))
    action(mode&&!report()?'Details':'Payslip',()=>slip(e))
  }
  if(!$('rows').children.length)$('rows').innerHTML='<tr><td colspan="7">No employees match your search.</td></tr>'
  $('summary').innerHTML=['Gross pay','Total deductions','Net payable'].map((s,i)=>'<div>'+s+'<b>'+money(totals[i])+'</b></div>').join('')
  $('statusLabel').textContent=stages[stage]+' · '+staff.length+' employees'
  $('hint').textContent=['Edit pay or preview a slip','Review slips before approval','Ready to post','Register locked'][stage]
  $('next').textContent=['Submit for review','Approve bill','Post bill',''][stage]
  $('next').hidden=report()||stage===3
  $('add').hidden=mode!==0||stage!==0
  $('back').hidden=report()||stage!==1 && stage!==2
  $('reset').hidden=report()
  if(report())$('hint').textContent='Monthly paybill report'
  else if(mode)$('hint').textContent='Illustrative amounts · '+(stage?'Review details':'Edit each claim before submission')
}
function edit(person){
  const e=person || defaults({name:'',days,basic:35000,tax:0,other:0,id:Math.max(...bill.staff.map(x=>x.id),seed.length)+1})
  $('content').innerHTML='<h2>'+(person?'Edit':'Add')+' employee</h2><label>Name<input name="employee" maxlength="55" required></label>'+
    '<div class="fields">'+Object.entries(fields(e)).map(([k,label])=>'<label>'+label+'<input type="number" required name="'+k+'" min="'+(k==='basic'?1:0)+'" max="'+(['days','holidays','duty'].includes(k)?days:k.endsWith('Rate')?100:9999999)+'" value="'+(e[k]??defaults(e)[k])+'"></label>').join('')+'</div><output></output>'
  form.elements.employee.readOnly=mode!==0
  form.elements.employee.value=e.name
  $('save').textContent='Save employee'
  function preview(){
    const data=new FormData(form)
    const updated={...e,name:data.get('employee').trim()}
    for(const k of Object.keys(fields(e)))updated[k]=Number(data.get(k))
    const p=calculate(updated)
    $('save').disabled=!/^\p{L}/u.test(updated.name)||p.net<0||updated.withdrawal>updated.balance
    form.querySelector('output').textContent=!/^\p{L}/u.test(updated.name)?'Start the name with a letter':updated.withdrawal>updated.balance?'Withdrawal exceeds balance':p.net<0?'Check amounts and deductions':'Net pay '+money(p.net)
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
  const labels=mode&&!report()?['Gross','Deductions','Net payable']:['Basic earned','Grade pay','Dearness allowance','Housing allowance','Other allowances','Advance recoveries','Gross pay','Provident fund','Income tax','Government deductions incl. PF and tax','Non-government deductions','Total deductions','Net pay']
  $('content').innerHTML='<small>'+modules[mode]+' / '+stages[bill.stage]+' / '+$('month').value+' / '+$('office').value+'</small><h2></h2>Employee E'+e.id+' · '+e.days+' paid days'+(mode&&!report()?Object.entries(fields(e)).map(([k,label])=>'<p>'+label+'<b>'+e[k]+'</b></p>').join(''):'')+Object.values(calculate(e)).map((v,i)=>'<p>'+labels[i]+'<b>'+money(v)+'</b></p>').join('')+'Sample payslip · For demonstration only'
  form.querySelector('h2').textContent=e.name
  $('save').disabled=false
  $('save').textContent='Print / PDF'
  form.onsubmit=event=>{event.preventDefault();window.print()}
  dialog.showModal()
}
$('closeBtn').onclick=()=>dialog.close()
$('csv').onclick=()=>{
  const columns=mode===10?['Account','Net']:mode===11?['Previous','Current','Change']:mode===12?['Gross','Tax','Net']:Object.keys(calculate(bill.staff[0]))
  const records=bill.staff.map(e=>{
    const p=calculate(e),prev=mode===11?previousNet(e):null
    const values=mode===10?['DEMO-'+e.id,p.net]:mode===11?[prev??'',p.net,prev===null?'':p.net-prev]:mode===12?[p.gross,p.tax,p.net]:Object.values(p)
    return [stages[bill.stage],e.id,e.name,...values]
  })
  const csv='Status,ID,Name,'+columns.join(',')+'\r\n'+records.map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}))
  a.download=modules[mode]+'-'+key+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
fetch('./staff.json').then(r=>r.json()).then(data=>{
  seed=data
  modules.forEach((label,i)=>{
    if(i===10)$('modules').insertAdjacentHTML('beforeend','<small>REPORTS</small>')
    const button=document.createElement('button')
    button.textContent=label
    button.onclick=()=>switchTo(i)
    $('modules').append(button)
  })
  switchTo(0)
  $('office').onchange=$('month').onchange=load
  $('search').oninput=render
  $('add').onclick=()=>edit()
  $('next').onclick=()=>{if(bill.stage===2&&!confirm('Post and lock this sample register?'))return;bill.stage++;persist()}
  $('back').onclick=()=>{bill.stage=0;persist()}
  $('reset').onclick=()=>{if(confirm('Reset this bill for the selected office and month to the sample data?')){localStorage.removeItem(key);load()}}
}).catch(()=>{$('hint').textContent='Unable to open sample data. Check browser storage and reload.'})
