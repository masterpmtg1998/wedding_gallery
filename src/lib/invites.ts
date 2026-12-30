import type { GuestInternalGroup, GuestInternalGroupMember } from '../api';

/** Categoria principal que guarda os convites físicos; cada subgrupo é um convite. */
export const INVITE_ROOT_NAME='Convites';

export type PaxType='adult'|'child'|'baby'|'staff';
export type InviteGuest={id:number;name:string;pax_type:PaxType|null;entry_group?:string|null;group_name?:string|null};
export type InviteTarget={inviteId:string}|{newName:string};
export type Invite={id:string;name:string;members:InviteGuest[]};
export type InviteSummary={
  invites:Invite[];emptyInvites:Invite[];unassigned:InviteGuest[];duplicated:InviteGuest[];
  totals:{people:number;adults:number;children:number;babies:number;staff:number;unclassified:number};
};

export function findInviteRoot(groups:GuestInternalGroup[]){
  return groups.find(g=>!g.parent_id&&g.name===INVITE_ROOT_NAME)??null;
}

/** Recalcula tudo a partir dos convidados activos; nunca usa totais guardados. */
export function summarizeInvites(guests:InviteGuest[],groups:GuestInternalGroup[],members:GuestInternalGroupMember[]):InviteSummary{
  const root=findInviteRoot(groups);
  const inviteGroups=root?groups.filter(g=>g.parent_id===root.id):[];
  const inviteIds=new Set(inviteGroups.map(g=>g.id));
  const byGuest=new Map<number,Set<string>>();
  for(const m of members){
    if(!inviteIds.has(m.group_id))continue;
    const id=Number(m.guest_id);
    byGuest.set(id,(byGuest.get(id)??new Set<string>()).add(m.group_id));
  }
  const all=inviteGroups.map(g=>({id:g.id,name:g.name,members:guests.filter(x=>byGuest.get(x.id)?.has(g.id))}));
  const count=(type:PaxType|null)=>guests.filter(g=>(g.pax_type??null)===type).length;
  return {
    invites:all.filter(i=>i.members.length>0),
    emptyInvites:all.filter(i=>i.members.length===0),
    unassigned:guests.filter(g=>!byGuest.has(g.id)),
    duplicated:guests.filter(g=>(byGuest.get(g.id)?.size??0)>1),
    totals:{people:guests.length,adults:count('adult'),children:count('child'),babies:count('baby'),staff:count('staff'),unclassified:count(null)},
  };
}

/** Sugere um nome para um convite novo; quem escolhe pode sempre mudá-lo. */
export function suggestInviteName(people:InviteGuest[]){
  if(!people.length)return '';
  return people.length===1?people[0].name:`Família ${people[0].name}`;
}
export function sameInviteName(a:string,b:string){return a.trim().toLocaleLowerCase('pt-PT')===b.trim().toLocaleLowerCase('pt-PT')}
