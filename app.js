'use strict';
const $=id=>document.getElementById(id);
const paths={wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M21 10h-6a3 3 0 0 0 0 6h6M16 13h.01"/>',dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',transfer:'<path d="M3 7h18m-4-4 4 4-4 4M21 17H3m4-4-4 4 4 4"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/>',settings:'<circle cx="12" cy="12" r="4"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3"/>',income:'<path d="M19 5 5 19M5 9v10h10"/>',expense:'<path d="M5 19 19 5M9 5h10v10"/>',edit:'<path d="m15 5 4 4M4 20l4-1 12-12a2.8 2.8 0 0 0-4-4L4 15z"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15"/>'};
const icon=n=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[n]||paths.wallet)+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const key='moneycrm-v1', fresh=()=>({spaces:['Личное','Семья','Satori Studio','Satori Home'],accounts:[],tx:[],payments:[],theme:false});
let db;try{db=JSON.parse(localStorage.getItem(key))||fresh()}catch{db=fresh()}
let page='dashboard',scope='all',editing;
const pages={dashboard:'Обзор',wallet:'Счета',transfer:'Операции',calendar:'Платежи',settings:'Настройки'};
const money=n=>(n/100).toLocaleString('ru-RU',{style:'currency',currency:'RUB'});
const today=()=>new Date().toLocaleDateString('sv-SE');
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const save=()=>{try{localStorage.setItem(key,JSON.stringify(db));render()}catch{alert('Не удалось сохранить данные. Экспортируйте резервную копию.')}};
const account=id=>db.accounts.find(a=>a.id===id);
const balance=a=>db.tx.reduce((n,t)=>n+(t.account===a.id?(t.type==='income'?t.amount:-t.amount):0)+(t.type==='transfer'&&t.to===a.id?t.amount:0),a.initial);
const options=(items,value)=>items.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(l)+'</option>').join('');
const btn=(label,action,id='',ico='')=>'<button type="button" class="secondary" data-action="'+action+'" data-id="'+esc(id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(ico?icon(ico):esc(label))+'</button>';
const card=(title,body)=>'<article class="card"><h2>'+title+'</h2>'+body+'</article>';
const empty='<p class="muted">Пока нет записей</p>';
const line=(glyph,name,detail,amount,buttons='')=>'<div class="item"><div class="lead"><span class="glyph">'+icon(glyph)+'</span><div><strong>'+esc(name)+'</strong><br><small>'+esc(detail)+'</small></div></div><div><strong>'+esc(amount)+'</strong> '+buttons+'</div></div>';
const controls=(type,id)=>btn('Редактировать','edit-'+type,id,'edit')+btn('Удалить','delete-'+type,id,'trash');
function render(){
document.body.classList.toggle('dark',db.theme);$('theme').textContent=db.theme?'Светлая тема':'Тёмная тема';
$('nav').innerHTML=Object.entries(pages).map(([k,v])=>'<button data-action="page" data-id="'+k+'" class="'+(k===page?'active':'')+'">'+icon(k)+esc(v)+'</button>').join('');
$('heading').textContent=page==='dashboard'?'Обзор финансов':pages[page];
$('scope').innerHTML=options([['all','Все пространства'],...db.spaces.map(s=>[s,s])],scope);
const accounts=db.accounts.filter(a=>scope==='all'||a.space===scope),ids=new Set(accounts.map(a=>a.id));
const tx=db.tx.filter(t=>ids.has(t.account)||(t.type==='transfer'&&ids.has(t.to))).sort((a,b)=>b.date.localeCompare(a.date));
const payments=db.payments.filter(p=>scope==='all'||p.space===scope).sort((a,b)=>a.date.localeCompare(b.date));
const accountRows=accounts.map(a=>line('wallet',a.name,a.space,money(balance(a)),page==='wallet'?controls('account',a.id):'')).join('')||empty;
const txRows=ts=>ts.map(t=>line(t.type,t.category,t.date+' · '+(account(t.account)?.name||'')+(t.type==='transfer'?' → '+(account(t.to)?.name||''):''),(t.type==='income'?'+':t.type==='expense'?'−':'')+money(t.amount),controls('tx',t.id))).join('')||empty;
const paymentRows=payments.map(p=>line('calendar',p.name,p.date+' · '+p.space,money(p.amount),controls('payment',p.id))).join('')||empty;
const sums=ts=>['income','expense'].map(k=>ts.filter(t=>t.type===k).reduce((n,t)=>n+t.amount,0));
let html='';
if(page==='dashboard'){
const [inc,out]=sums(tx.filter(t=>t.date.startsWith(today().slice(0,7))));
const total=accounts.reduce((n,a)=>n+balance(a),0);
const months=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);return {label:d.toLocaleDateString('ru-RU',{month:'short'}),v:sums(tx.filter(t=>t.date.startsWith(d.toLocaleDateString('sv-SE').slice(0,7))))}});
const max=Math.max(1,...months.flatMap(m=>m.v));
const chart='<div class="bars">'+months.map(m=>'<div class="barcol">'+m.v.map((v,i)=>'<div class="bar '+(i?'out':'')+'" style="height:'+v/max*100+'%" title="'+money(v)+'"></div>').join('')+'</div>').join('')+'</div><div class="labels">'+months.map(m=>'<span>'+m.label+'</span>').join('')+'</div><p class="muted">Доходы • Расходы</p>';
html='<div class="cards"><div class="card balance"><small>Общий баланс</small><div class="amount">'+money(total)+'</div><small>Счетов: '+accounts.length+'</small></div><div class="card"><small>Доходы за месяц</small><div class="amount green">'+money(inc)+'</div></div><div class="card"><small>Расходы за месяц</small><div class="amount">'+money(out)+'</div></div></div><div class="split">'+card('Движение средств',chart)+card('Мои счета',accountRows+btn('Добавить счёт','new-account'))+'</div><div class="split">'+card('Последние операции',txRows(tx.slice(0,5)))+card('Платёжный календарь',paymentRows+btn('Добавить платёж','new-payment'))+'</div>';
}
if(page==='wallet')html=card('Мои счета',accountRows+btn('Добавить счёт','new-account'));
if(page==='transfer')html=card('История операций',txRows(tx));
if(page==='calendar')html=card('Платёжный календарь',paymentRows+btn('Добавить платёж','new-payment'));
if(page==='settings')html=card('Финансовые пространства',db.spaces.map(s=>line('wallet',s,'','')).join('')+btn('Создать пространство','new-space'))+card('Настройки',btn('Сменить тему','theme')+' '+btn('Экспорт JSON','backup')+'<p class="muted">Данные хранятся в этом браузере. Валюта — рубль.</p>');
$('content').innerHTML=html;
}
const input=(n,l,v='',type='text',extra='')=>'<label>'+l+'<input required name="'+n+'" type="'+type+'" value="'+esc(v)+'" '+extra+'></label>';
const select=(n,l,items,v)=>'<label>'+l+'<select required name="'+n+'">'+options(items,v)+'</select></label>';
const collection={account:'accounts',tx:'tx',payment:'payments'};
function openForm(type,id){
if(type==='tx'&&!db.accounts.length){openForm('account');return}
const a=db[collection[type]]?.find(x=>x.id===id)||{};editing={type,id};
const spaces=db.spaces.map(s=>[s,s]),accounts=db.accounts.map(a=>[a.id,a.name+' · '+a.space]);
$('formTitle').textContent={account:'Счёт',tx:'Операция',payment:'Плановый платёж',space:'Финансовое пространство'}[type];
let fields='';
if(type==='account')fields=input('name','Название',a.name)+select('space','Пространство',spaces,a.space||scope)+input('initial','Начальный остаток, ₽',(a.initial||0)/100,'number','step="0.01"');
if(type==='tx')fields=select('type','Тип',[['expense','Расход'],['income','Доход'],['transfer','Перевод']],a.type)+select('account','Счёт',accounts,a.account||db.accounts.find(x=>x.space===scope)?.id)+'<div id="destination">'+select('to','На счёт',accounts,a.to)+'</div>'+input('amount','Сумма, ₽',a.amount?a.amount/100:'','number','min="0.01" step="0.01"')+input('category','Категория или описание',a.category)+input('date','Дата',a.date||today(),'date');
if(type==='payment')fields=input('name','Название',a.name)+select('space','Пространство',spaces,a.space||scope)+input('amount','Сумма, ₽',a.amount?a.amount/100:'','number','min="0.01" step="0.01"')+input('date','Дата',a.date||today(),'date');
if(type==='space')fields=input('name','Название');
$('fields').innerHTML=fields;
if(type==='tx'){const f=$('form').elements;const sync=()=>{$('destination').hidden=f.type.value!=='transfer';f.to.disabled=f.type.value!=='transfer'};f.type.onchange=sync;sync()}
$('modal').showModal();
}
$('form').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target)),{type,id}=editing;
if(type==='space'){const n=d.name.trim();if(!n||n==='all'||db.spaces.includes(n)){alert('Введите уникальное название');return}db.spaces.push(n)}
else{const k=type==='account'?'initial':'amount';d[k]=Math.round(Number(d[k])*100);if(!Number.isSafeInteger(d[k])||(k==='amount'&&d[k]<=0)){alert('Проверьте сумму');return}if(type==='tx'&&d.type==='transfer'&&d.account===d.to){alert('Выберите разные счета');return}d.id=id||uid();const list=db[collection[type]],i=list.findIndex(x=>x.id===id);if(i<0)list.push(d);else list[i]=d}
$('modal').close();save()};
function remove(type,id){if(type==='account'&&db.tx.some(t=>t.account===id||t.to===id)){alert('Сначала удалите или перенесите операции счёта.');return}if(confirm('Удалить запись?')){db[collection[type]]=db[collection[type]].filter(x=>x.id!==id);save()}}
function theme(){db.theme=!db.theme;save()}
function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));a.download='moneycrm-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const [action,type]=b.dataset.action.split('-'),id=b.dataset.id;if(action==='page'){page=id;render()}if(action==='new')openForm(type);if(action==='edit')openForm(type,id);if(action==='delete')remove(type,id);if(action==='theme')theme();if(action==='backup')backup()});
$('scope').onchange=e=>{scope=e.target.value;render()};$('theme').onclick=theme;$('add').onclick=()=>openForm('tx');$('cancel').onclick=()=>$('modal').close();document.querySelector('[data-icon]').innerHTML=icon('wallet');render();
