import { useMemo, useState } from 'react';
import { Mail } from 'lucide-react';
import { summarizeInvites, type InviteGuest, type PaxType } from '../lib/invites';
import type { GuestInternalGroup, GuestInternalGroupMember } from '../api';

type Props={guests:InviteGuest[];groups:GuestInternalGroup[];members:GuestInternalGroupMember[]};
const paxLabel:Record<PaxType,string>={adult:'adulto',child:'criança',baby:'bebé',staff:'staff'};

export default function InvitePanel({guests,groups,members}:Props){
  const [open,setOpen]=useState(false);
  const s=useMemo(()=>summarizeInvites(guests,groups,members),[guests,groups,members]);
  const label=(g:InviteGuest)=>g.pax_type&&g.pax_type!=='adult'?`${g.name} (${paxLabel[g.pax_type]})`:g.name;
  return <section className="invite-panel">
    <div className="guest-classification-toolbar">
      <div><Mail size={16}/><div><strong>Convites físicos</strong><small>Um por agregado. Os totais são calculados a partir dos convidados activos.</small></div></div>
      <button onClick={()=>setOpen(v=>!v)} aria-expanded={open}>{open?'Fechar':'Ver convites'}</button>
    </div>
    <div className="planner-mini-stats">
      <div><span>Convites</span><strong>{s.invites.length}</strong></div>
      <div><span>Sem convite</span><strong>{s.unassigned.length}</strong></div>
      <div><span>Crianças</span><strong>{s.totals.children}</strong></div>
      <div><span>Bebés</span><strong>{s.totals.babies}</strong></div>
    </div>
    <p className="invite-note">{s.totals.adults} adultos confirmados e {s.totals.unclassified} pessoas com categoria por definir.</p>
    {s.duplicated.length>0&&<p className="portal-message" role="alert">Em mais do que um convite: {s.duplicated.map(g=>g.name).join(', ')}</p>}
    {open&&<div className="invite-list">
      {s.invites.map(i=><article key={i.id}><strong>{i.name}</strong><span>{i.members.length}</span><small>{i.members.map(label).join(', ')}</small></article>)}
      {s.unassigned.length>0&&<article className="pending"><strong>Sem convite atribuído</strong><span>{s.unassigned.length}</span><small>{s.unassigned.map(label).join(', ')}</small></article>}
    </div>}
  </section>;
}
