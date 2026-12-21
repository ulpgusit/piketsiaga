(() => {
  const data = window.PIKET_DATA;
  const shifts = [
    {name:'Pagi', start:8, end:16, display:'08.00–16.00'},
    {name:'Sore', start:16, end:22, display:'16.00–22.00'},
    {name:'Malam', start:22, end:8, display:'22.00–08.00'}
  ];
  const techs = ['assets/teknisi-ceria.png','assets/teknisi-siaga.png','assets/teknisi-ramah.png','assets/teknisi-siap.png','assets/teknisi-bangga.png','assets/teknisi-tegas.png','assets/teknisi-ramah2.png'];
  const zone = 'Asia/Jakarta';
  const $ = id => document.getElementById(id);
  const dateISO = (date) => new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
  const fmtDate = iso => new Intl.DateTimeFormat('id-ID',{timeZone:zone,weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date(`${iso}T12:00:00+07:00`));
  const parseLocal = iso => new Date(`${iso}T08:00:00+07:00`);
  const fmtShort = iso => new Intl.DateTimeFormat('id-ID',{timeZone:zone,day:'numeric',month:'short'}).format(parseLocal(iso));
  const addDays = (iso, n) => { const d=parseLocal(iso); d.setUTCDate(d.getUTCDate()+n); return dateISO(d); };
  const dateStart = new Date(`${data.start}T00:00:00+07:00`);
  const dateEnd = new Date(`${data.end}T23:59:59+07:00`);
  const now = new Date();
  const today = dateISO(now);
  let viewedIndex = null;
  let toastTimer;
  const slots = [];
  for(let d=data.start; d<=data.end; d=addDays(d,1)) shifts.forEach((shift,index)=>slots.push({date:d,shift,index}));
  const nowJakarta = new Date(new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).format(now));
  const h = Number(new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',hourCycle:'h23'}).format(now));
  const activeIndex = slots.findIndex(x => x.date===today && ((x.index===0&&h>=8&&h<16)||(x.index===1&&h>=16&&h<22)||(x.index===2&&(h>=22||h<8))));
  const defaultIndex = activeIndex >= 0 ? activeIndex : slots.findIndex(x=>x.date>=today);
  const baseIndex = defaultIndex >= 0 ? defaultIndex : slots.length-1;
  const minViewIndex = Math.max(0,baseIndex-1);
  const maxViewIndex = Math.min(slots.length-1,baseIndex+1);
  viewedIndex = baseIndex;
  const entries = [];
  for(const day of data.schedules) for(const area of day.areas) for(const shift of shifts){
    const name=area.shifts[shift.name];
    if(name) entries.push({date:day.date,shift:shift.name,area:area.name,name});
  }

  function getSlot(index){ return slots[Math.max(0,Math.min(slots.length-1,index))]; }
  function lookup(date,shift){ return entries.filter(e=>e.date===date&&e.shift===shift); }
  function setCrew(container, rows){
    container.replaceChildren();
    if(!rows.length){const p=document.createElement('div');p.className='crew-row';p.textContent='Belum ada data petugas yang tervalidasi untuk giliran ini.';container.append(p);return;}
    for(const row of rows){const el=document.createElement('div');el.className='crew-row';const area=document.createElement('b');area.textContent=row.area;const name=document.createElement('span');name.textContent=row.name;el.append(area,name);container.append(el);}
  }
  function summary(date, shift){const rows=lookup(date,shift);return rows.length?`${rows.length} area · ${rows.slice(0,2).map(r=>r.name.split(' ')[0]).join(' & ')}`:'Data giliran belum tersedia';}
  function isLive(slot){return activeIndex>=0&&slots[activeIndex]===slot;}
  function renderNeighbor(prefix,slot,artIndex){
    const card=$(prefix+'Card');
    const shareButton=$('share'+prefix[0].toUpperCase()+prefix.slice(1));
    card.classList.toggle('is-empty',!slot);
    card.setAttribute('aria-disabled',String(!slot));
    shareButton.disabled=!slot;
    if(!slot){$(prefix+'Date').textContent='—';$(prefix+'Shift').textContent='—';$(prefix+'Summary').textContent='Tidak ada giliran lain';$(prefix+'Image').removeAttribute('src');return;}
    $(prefix+'Date').textContent=fmtShort(slot.date)+' · '+slot.shift.display;
    $(prefix+'Shift').textContent=slot.shift.name;
    $(prefix+'Summary').textContent=summary(slot.date,slot.shift.name);
    $(prefix+'Image').src=techs[artIndex%techs.length];
  }
  function renderCards(){
    const current=getSlot(viewedIndex), previous=viewedIndex>0?getSlot(viewedIndex-1):null, next=viewedIndex<slots.length-1?getSlot(viewedIndex+1):null;
    const live=isLive(current);
    $('todayLabel').textContent = fmtDate(today);
    $('currentStatus').textContent=live?'SEDANG BERLANGSUNG':(today<data.start?'MULAI 18 DESEMBER':(today>data.end?'PERIODE BERAKHIR':'PILIHAN SHIFT'));
    $('currentDate').textContent=fmtDate(current.date).toUpperCase();
    $('currentShift').textContent=current.shift.name;
    $('currentTime').textContent=current.shift.display+' WIB';
    const rows=lookup(current.date,current.shift.name);
    $('crewCount').textContent=rows.length?`${rows.length} area pelayanan berjaga`:'Belum ada transkripsi tervalidasi untuk tanggal ini';
    setCrew($('currentCrew'),rows);
    $('currentImage').src=techs[(current.index+Math.floor(viewedIndex/3))%techs.length];
    renderNeighbor('previous',previous,viewedIndex+1);
    renderNeighbor('next',next,viewedIndex+2);
    $('carouselCounter').textContent=`${viewedIndex+1} / ${slots.length}`;
    $('periodNotice').hidden=today>=data.start&&today<=data.end;
    if(today<data.start) $('periodNotice').textContent=`Jadwal dimulai ${fmtDate(data.start)}. Kartu menampilkan giliran pertama yang akan datang.`;
    else $('periodNotice').textContent='Periode jadwal ini telah berakhir. Pilih tanggal atau rentang sebelumnya di bagian jadwal lengkap.';
  }
  function buildStrip(){
    $('shiftStrip').replaceChildren();
    shifts.forEach((s,i)=>{const chip=document.createElement('div');chip.className='shift-chip'+(activeIndex>=0&&slots[activeIndex].shift.name===s.name?' active':'');chip.innerHTML=`${s.name}<b>${s.display}</b>`;$('shiftStrip').append(chip);});
  }
  function renderTable(){
    const from=$('dateFrom').value, to=$('dateTo').value, name=$('nameFilter').value.trim().toLocaleLowerCase('id-ID'), areaFilter=$('areaFilter').value.trim().toLocaleLowerCase('id-ID'), shift=$('shiftFilter').value;
    const rows=entries.filter(e=>(!from||e.date>=from)&&(!to||e.date<=to)&&(!name||e.name.toLocaleLowerCase('id-ID').includes(name))&&(!areaFilter||e.area.toLocaleLowerCase('id-ID').includes(areaFilter))&&(shift==='all'||e.shift===shift)).sort((a,b)=>a.date.localeCompare(b.date)||shifts.findIndex(s=>s.name===a.shift)-shifts.findIndex(s=>s.name===b.shift)||a.area.localeCompare(b.area));
    const body=$('scheduleRows');body.replaceChildren();
    const byDate=new Map();for(const row of rows){if(!byDate.has(row.date))byDate.set(row.date,[]);byDate.get(row.date).push(row);}
    for(const [date,dayRows] of byDate){
      const groupTr=document.createElement('tr'),groupTd=document.createElement('td');groupTd.colSpan=4;const details=document.createElement('details');details.className='schedule-day';
      const summary=document.createElement('summary'),dateLabel=document.createElement('span'),count=document.createElement('span'),chevron=document.createElement('span');
      dateLabel.className='schedule-day-date';dateLabel.textContent=fmtShort(date)+(date.startsWith('2027')?' 2027':' 2026');count.className='schedule-day-count';count.textContent=`${dayRows.length} jadwal`;chevron.className='schedule-day-chevron';chevron.textContent='⌄';summary.append(dateLabel,count,chevron);details.append(summary);
      const inner=document.createElement('table');inner.className='day-entries';const innerBody=document.createElement('tbody');
      for(const row of dayRows){const tr=document.createElement('tr');const dateCell=document.createElement('td');dateCell.className='date-cell';const dateButton=document.createElement('button');dateButton.className='table-filter-link';dateButton.dataset.filter='date';dateButton.dataset.value=row.date;dateButton.textContent=fmtShort(row.date)+(row.date.startsWith('2027')?' 2027':' 2026');dateCell.append(dateButton);const shiftCell=document.createElement('td'),badge=document.createElement('span');badge.className='shift-badge '+row.shift.toLowerCase();badge.textContent=row.shift;shiftCell.append(badge);const areaCell=document.createElement('td');areaCell.className='area-cell';const areaButton=document.createElement('button');areaButton.className='table-filter-link';areaButton.dataset.filter='area';areaButton.dataset.value=row.area;areaButton.textContent=row.area;areaCell.append(areaButton);const personCell=document.createElement('td');personCell.className='person-cell';const nameButton=document.createElement('button');nameButton.className='table-filter-link';nameButton.dataset.filter='name';nameButton.dataset.value=row.name;nameButton.textContent=row.name;personCell.append(nameButton);tr.append(dateCell,shiftCell,areaCell,personCell);innerBody.append(tr);}
      inner.append(innerBody);details.append(inner);groupTd.append(details);groupTr.append(groupTd);body.append(groupTr);
    }
    $('resultText').textContent=`Menampilkan ${rows.length} dari ${entries.length} penugasan yang tervalidasi`;
    $('scheduleTotal').textContent=entries.length;
  }
  function toast(message){const t=$('toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2800);}
  async function shareCard(slot,label,imageSrc){
    if(!slot)return;
    const width=1200,height=920,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,width,height);bg.addColorStop(0,'#173f43');bg.addColorStop(1,'#102e37');ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#f4c84b';ctx.fillRect(0,0,14,height);
    ctx.fillStyle='#b9d0bf';ctx.font='700 24px Arial';ctx.fillText(label,58,68);
    ctx.fillStyle='#f5f6ee';ctx.font='700 50px Arial';ctx.fillText(fmtDate(slot.date),58,145);
    ctx.fillStyle='#f4c84b';ctx.font='700 74px Arial';ctx.fillText(slot.shift.name,58,237);
    ctx.fillStyle='#d8e3d9';ctx.font='500 27px Arial';ctx.fillText(slot.shift.display+' WIB',62,282);
    const rows=lookup(slot.date,slot.shift.name);
    ctx.fillStyle='#d5e1d8';ctx.font='700 19px Arial';ctx.fillText('AREA / TIM',62,344);ctx.fillText('PETUGAS',500,344);
    ctx.strokeStyle='#ffffff2b';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(58,362);ctx.lineTo(1140,362);ctx.stroke();
    ctx.font='600 22px Arial';
    rows.forEach((row,i)=>{const y=402+i*42;ctx.fillStyle='#e1ebe1';ctx.fillText(row.area,62,y);ctx.fillStyle='#ffffff';ctx.fillText(row.name,500,y);ctx.strokeStyle='#ffffff17';ctx.beginPath();ctx.moveTo(58,y+15);ctx.lineTo(1140,y+15);ctx.stroke();});
    try{const tech=new Image();tech.src=imageSrc;await tech.decode();ctx.globalAlpha=.18;ctx.drawImage(tech,870,24,280,300);ctx.globalAlpha=1;}catch{}
    ctx.fillStyle='#a9beb2';ctx.font='700 17px Arial';ctx.fillText('PIKET SIAGA NATARU · ULP GUNUNGSITOLI',62,870);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob){toast('PNG kartu tidak berhasil dibuat.');return;}
    const filename=`piket-${label.toLocaleLowerCase('id-ID').replace(/[^a-z0-9]+/g,'-')}-${slot.date}.png`;
    const file=new File([blob],filename,{type:'image/png'});
    try{
      if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({title:`${label} · Piket Siaga Nataru`,text:`${label} — ${slot.shift.name}, ${fmtDate(slot.date)} (${slot.shift.display} WIB)`,files:[file]});
      else{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Kartu PNG diunduh dan siap dibagikan.');}
    }catch(e){if(e.name!=='AbortError')toast('Kartu PNG gagal dibagikan.');}
  }
  function exportPDF(){const rows=entries.filter(e=>(!$('dateFrom').value||e.date>=$('dateFrom').value)&&(!$('dateTo').value||e.date<=$('dateTo').value)&&(!$('nameFilter').value.trim()||e.name.toLocaleLowerCase('id-ID').includes($('nameFilter').value.trim().toLocaleLowerCase('id-ID')))&&(!$('areaFilter').value.trim()||e.area.toLocaleLowerCase('id-ID').includes($('areaFilter').value.trim().toLocaleLowerCase('id-ID')))&&($('shiftFilter').value==='all'||e.shift===$('shiftFilter').value));if(!rows.length){toast('Tidak ada penugasan tervalidasi pada pilihan ini.');return;}window.print();}
  $('dateFrom').value=data.start;$('dateTo').value=data.end;
  $('dateFrom').addEventListener('change',renderTable);$('dateTo').addEventListener('change',renderTable);$('nameFilter').addEventListener('input',renderTable);$('areaFilter').addEventListener('input',renderTable);$('shiftFilter').addEventListener('change',renderTable);
  $('scheduleRows').addEventListener('click',e=>{const link=e.target.closest('.table-filter-link');if(!link)return;const value=link.dataset.value;if(link.dataset.filter==='date'){$('dateFrom').value=value;$('dateTo').value=value;$('nameFilter').value='';$('areaFilter').value='';$('shiftFilter').value='all';}else if(link.dataset.filter==='area'){$('dateFrom').value=data.start;$('dateTo').value=data.end;$('areaFilter').value=value;$('nameFilter').value='';$('shiftFilter').value='all';}else{$('dateFrom').value=data.start;$('dateTo').value=data.end;$('nameFilter').value=value;$('areaFilter').value='';$('shiftFilter').value='all';}renderTable();document.querySelector('.filter-panel').scrollIntoView({behavior:'smooth',block:'center'});});
  $('clearFilters').addEventListener('click',()=>{$('dateFrom').value=data.start;$('dateTo').value=data.end;$('nameFilter').value='';$('areaFilter').value='';$('shiftFilter').value='all';renderTable();});
  const moveView=delta=>{viewedIndex=Math.max(0,Math.min(slots.length-1,viewedIndex+delta));renderCards();};
  let autoStopped=false;
  $('prevBtn').addEventListener('click',()=>moveView(-1));$('nextBtn').addEventListener('click',()=>moveView(1));$('returnCurrent').addEventListener('click',()=>{viewedIndex=baseIndex;renderCards();autoStopped=true;clearInterval(autoTimer);});$('pdfBtn').addEventListener('click',exportPDF);
  $('shareCurrent').addEventListener('click',()=>shareCard(getSlot(viewedIndex),isLive(getSlot(viewedIndex))?'PIKET SAAT INI':'GILIRAN TERPILIH',$('currentImage').src));
  $('sharePrevious').addEventListener('click',e=>{e.stopPropagation();if(viewedIndex>0)shareCard(getSlot(viewedIndex-1),'GILIRAN SEBELUMNYA',$('previousImage').src);});
  $('shareNext').addEventListener('click',e=>{e.stopPropagation();if(viewedIndex<slots.length-1)shareCard(getSlot(viewedIndex+1),'GILIRAN BERIKUTNYA',$('nextImage').src);});
  [['previousCard',-1],['nextCard',1]].forEach(([id,delta])=>{const card=$(id);card.addEventListener('click',e=>{if(e.target.closest('.share-icon'))return;if(!card.classList.contains('is-empty'))moveView(delta);});card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!card.classList.contains('is-empty')){e.preventDefault();moveView(delta);}});});
  let touchX=0;const carousel=$('carousel');carousel.addEventListener('touchstart',e=>touchX=e.changedTouches[0].screenX,{passive:true});carousel.addEventListener('touchend',e=>{const dx=e.changedTouches[0].screenX-touchX;if(Math.abs(dx)>55)moveView(dx<0?1:-1);},{passive:true});
  const advanceView=()=>{viewedIndex=viewedIndex>=maxViewIndex?minViewIndex:viewedIndex+1;renderCards();};
  let autoTimer=setInterval(advanceView,15000);carousel.addEventListener('mouseenter',()=>clearInterval(autoTimer));carousel.addEventListener('mouseleave',()=>{if(!autoStopped)autoTimer=setInterval(advanceView,15000);});
  buildStrip();renderCards();renderTable();
})();




