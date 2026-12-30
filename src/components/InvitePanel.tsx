import { useMemo, useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { sameInviteName, suggestInviteName, summarizeInvites, type InviteGuest, type InviteTarget, type PaxType } from '../lib/invites';
import type { GuestInternalGroup, GuestInternalGroupMember } from '../api';

type Props={
  guests:InviteGuest[];groups:GuestInternalGroup[];members:GuestInternalGroupMember[];
  onAssign:(guestIds:number[],target:InviteTarget)=>Promise<void>;
  onPaxChange:(guestId:number,pax:PaxType|null)=>Promise<void>;
};
const paxLabel:Record<PaxType,string>={adult:'adulto',child:'criança',baby:'bebé',staff:'staff'};
const sideLabel:Record<string,string>={familia_noivo:'Família Noivo',familia_noiva:'Família Noiva',amigos:'Amigos'};

export default function InvitePanel({guests,groups,members,onAssign,onPaxChange}:Props){
  const [open,setOpen]=useState(false);
  const [selected,setSelected]=useState<number[]>([]);
  const [mode,setMode]=useState<'new'|'existing'>('new');
  const [typedName,setTypedName]=useState<string|null>(null);
  const [inviteId,setInviteId]=useState('');
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const s=useMemo(()=>summarizeInvites(guests,groups,members),[guests,groups,members]);
  const allInvites=useMemo(()=>[...s.invites,...s.emptyInvites].sort((a,b)=>a.name.localeCompare(b.name,'pt')),[s]);
  const label=(g:InviteGuest)=>g.pax_type&&g.pax_type!=='adult'?`${g.name} (${paxLabel[g.pax_type]})`:g.name;

  const chosen=selected.map(id=>s.unassigned.find(g=>g.id===id)).filter((g):g is InviteGuest=>Boolean(g));
  const newName=typedName??suggestInviteName(chosen);
  const nameTaken=mode==='new'&&s.invites.some(i=>sameInviteName(i.name,newName));
  const ready=chosen.length>0&&(mode==='new'?Boolean(newName.trim())&&!nameTaken:Boolean(inviteId));
  const sides=[...new Set(s.unassigned.map(g=>g.entry_group??''))];
  const assigned=s.totals.people-s.unassigned.length;

  function toggle(id:number){setStatus('');setError('');setSelected(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id])}
  async function save(){
    if(!ready||busy)return;
    setBusy(true);setError('');
    const inviteName=mode==='new'?newName.trim():allInvites.find(i=>i.id===inviteId)?.name??'';
    try{
      await onAssign(chosen.map(g=>g.id),mode==='new'?{newName:inviteName}:{inviteId});
      setStatus(`Guardado em "${inviteName}": ${chosen.map(g=>g.name).join(', ')}.`);
      setSelected([]);setTypedName(null);setInviteId('');setMode('new');
    }catch(e:any){setError(e.message||'Não foi possível guardar. Verifica a ligação e tenta outra vez.')}
    finally{setBusy(false)}
  }
  async function changePax(id:number,value:string){
    setError('');
    try{await onPaxChange(id,(value||null) as PaxType|null)}catch(e:any){setError(e.message||'Não foi possível guardar a categoria.')}
  }

  return <section className="invite-panel">
    <div className="invite-pending">
      <div className="invite-pending-head">
        <h3>{s.unassigned.length===0?'Todos têm convite':s.unassigned.length===1?'1 pessoa sem convite':`${s.unassigned.length} pessoas sem convite`}</h3>
        <span>{assigned} de {s.totals.people} já têm</span>
      </div>
      <progress max={Math.max(s.totals.people,1)} value={assigned} aria-label="Pessoas com convite"/>
      {s.unassigned.length>0&&<>
        <p>Escolhe quem vai no mesmo convite. Quem vai sozinho também precisa de um.</p>
        {sides.map(side=><div className="invite-pending-group" key={side}>
          <h4>{sideLabel[side]??'Outros'}</h4>
          {s.unassigned.filter(g=>(g.entry_group??'')===side).map(g=><div className={'invite-pending-row'+(selected.includes(g.id)?' selected':'')} key={g.id}>
            <label><input type="checkbox" checked={selected.includes(g.id)} disabled={busy} onChange={()=>toggle(g.id)}/><span><strong>{g.name}</strong>{g.group_name&&<small>{g.group_name}</small>}</span></label>
            <select aria-label={'Categoria de '+g.name} value={g.pax_type??''} disabled={busy} onChange={e=>void changePax(g.id,e.target.value)}>
              <option value="">Idade?</option><option value="adult">Adulto</option><option value="child">Criança</option><option value="baby">Bebé</option>
            </select>
          </div>)}
        </div>)}
      </>}
      {status&&<p className="invite-status" role="status"><CheckCircle2 size={16}/>{status}</p>}
      {error&&<p className="invite-error" role="alert">{error}</p>}
      {chosen.length>0&&<form className="invite-assign" onSubmit={e=>{e.preventDefault();void save()}}>
        <strong>{chosen.map(g=>g.name).join(', ')}</strong>
        <div className="invite-assign-mode" role="group" aria-label="Tipo de convite">
          <button type="button" aria-pressed={mode==='new'} onClick={()=>setMode('new')}>Convite novo</button>
          <button type="button" aria-pressed={mode==='existing'} onClick={()=>setMode('existing')}>Juntar a um existente</button>
        </div>
        {mode==='new'
          ?<label>Nome do convite<input value={newName} onChange={e=>setTypedName(e.target.value)}/></label>
          :<label>Convite<select value={inviteId} onChange={e=>setInviteId(e.target.value)}>
            <option value="">Escolher convite</option>
            {allInvites.map(i=><option key={i.id} value={i.id}>{i.name}{i.members.length?` (${i.members.map(g=>g.name).join(', ')})`:''}</option>)}
          </select></label>}
        {nameTaken&&<p className="invite-error">Já existe um convite com este nome. Muda o nome ou junta ao existente.</p>}
        <button className="primary" disabled={!ready||busy}>{busy?'A guardar…':'Guardar convite'}</button>
      </form>}
    </div>
    <div className="planner-mini-stats">
      <div><span>Convites</span><strong>{s.invites.length}</strong></div>
      <div><span>Pessoas</span><strong>{s.totals.people}</strong></div>
      <div><span>Crianças</span><strong>{s.totals.children}</strong></div>
      <div><span>Bebés</span><strong>{s.totals.babies}</strong></div>
    </div>
    <p className="invite-note">{s.totals.unclassified} pessoas ainda sem idade definida.</p>
    {s.duplicated.length>0&&<p className="invite-error" role="alert">Em mais do que um convite: {s.duplicated.map(g=>g.name).join(', ')}</p>}
    <div className="guest-classification-toolbar">
      <div><Mail size={16}/><div><strong>Lista de convites</strong><small>Um por agregado, com quem vai em cada um.</small></div></div>
      <button onClick={()=>setOpen(v=>!v)} aria-expanded={open}>{open?'Fechar':'Ver convites'}</button>
    </div>
    {open&&<div className="invite-list">
      {s.invites.map(i=><article key={i.id}><strong>{i.name}</strong><span>{i.members.length}</span><small>{i.members.map(label).join(', ')}</small></article>)}
    </div>}
  </section>;
}
