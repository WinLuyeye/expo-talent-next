import {filterApplications,filterKeys,isDemo,type ApplicationFilter} from './application-model';
import {statuses,type Entry,type Values} from './shared';
export const workspaceViews=['overview','apps','traffic','verify','mail','gallery','settings','accounts','security','audit'] as const;
export type WorkspaceView=typeof workspaceViews[number];
export const pageSizes=[15,25,50] as const;
export const summaryFields=['nom','postnom','prenom','promotion','categorie','filiere','departement','vacation','type','synthetic'] as const;
export const searchFields=[...summaryFields,'telephone'] as const;
export type ProjectedRow={id:string;matricule:string;email?:string;status:string;created:string}&Record<string,unknown>;
export function projectedEntry(row:ProjectedRow,includeSearch=false):Entry{
 const data:Values={};for(const key of includeSearch?searchFields:summaryFields){const value=row[key];if(typeof value==='string'||typeof value==='boolean'||typeof value==='number')data[key]=value;}
 return {id:row.id,matricule:row.matricule,status:row.status,created:row.created,email:includeSearch?row.email||'':'',data,attachment:null,original_name:null};
}
export function listMetadata(rows:Entry[]){return {total:rows.length,demo:rows.filter(isDemo).length,options:Object.fromEntries(filterKeys.map(k=>[k,k==='status'?[...statuses]:[...new Set(rows.map(r=>String(r.data[k]??'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))]))};}
export function filteredPage(rows:Entry[],filter:ApplicationFilter,page:number,size:number){
 const filtered=filterApplications(rows,filter),total=filtered.length,pages=Math.max(1,Math.ceil(total/size)),current=Math.min(page,pages);
 return {rows:filtered.slice((current-1)*size,current*size),total,page:current,pages};
}
export function canUseDatabasePage(filter:ApplicationFilter){return !filter.search.trim()&&filter.scope==='all'&&!filter.participantsOnly&&filterKeys.every(k=>!filter.filters[k]);}
export type ApplicationPage={rows:Entry[];total:number;page:number;pages:number};
export type ListMetadata=ReturnType<typeof listMetadata>;
