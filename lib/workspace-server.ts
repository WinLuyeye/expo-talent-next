import 'server-only';
import {db,must,settings,gallery,allRows} from './server';
import {launchStatus} from './launch-runtime';
import {canUseDatabasePage,filteredPage,listMetadata,projectedEntry,summaryFields,searchFields,type WorkspaceView,type ProjectedRow} from './workspace-model';
import type {ApplicationFilter} from './application-model';
// Select scalar JSON fields only: motivations, descriptions, consent and attachment paths stay out of list payloads.
function columns(search=false){return ['id','matricule','status','created',...(search?['email']:[]),...(search?searchFields:summaryFields).map(k=>`${k}:data->>${k}`)].join(',');}
async function projectedRows(search=false){return (await allRows('applications','created',columns(search),'ascending')).map(r=>projectedEntry(r as ProjectedRow,search));}
export async function workspace(view:WorkspaceView,owner:boolean){
 const config=await settings();
 const base={applications:[],settings:config,gallery:[],outbox:[],admins:[],...(owner?{launch:launchStatus(config)}:{})};
 if(view==='overview')return {...base,applications:await projectedRows()};
 if(view==='apps')return {...base,list:listMetadata(await projectedRows())};
 if(view==='mail')return {...base,outbox:await allRows('outbox','created','id,app_id,recipient,subject,state,error')};
 if(view==='gallery'&&owner)return {...base,gallery:await gallery()};
 if((view==='accounts'||view==='audit')&&owner){const roles=await allRows('admin_roles','id');const admins=await Promise.all(roles.map(async r=>{const u=await db().auth.admin.getUserById(r.id);return {id:r.id,email:u.data.user?.email||'',role:r.role};}));return {...base,admins};}
 return base;
}
export async function applicationPage(filter:ApplicationFilter,page:number,size:number){
 if(canUseDatabasePage(filter)){
  const d=db();const count=await d.from('applications').select('id',{count:'exact',head:true});if(count.error||count.count===null)throw Error('Comptage indisponible');
  const total=count.count,pages=Math.max(1,Math.ceil(total/size)),current=Math.min(page,pages);
  const rows=must(await d.from('applications').select(columns()).order('created',{ascending:false}).order('id',{ascending:true}).range((current-1)*size,current*size-1));
  return {rows:(rows as unknown as ProjectedRow[]).map(r=>projectedEntry(r)),total,page:current,pages};
 }
 // Preserve exactly the existing accent-insensitive/multi-word search and filters.
 // Only compact projections are scanned; only the requested page is sent to the browser.
 const result=filteredPage(await projectedRows(true),filter,page,size);
 return {...result,rows:result.rows.map(r=>({...r,email:'',data:Object.fromEntries(summaryFields.filter(k=>k in r.data).map(k=>[k,r.data[k]]))}))};
}
