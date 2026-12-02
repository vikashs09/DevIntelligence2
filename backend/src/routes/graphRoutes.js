import express from 'express';
import {auth, requireTeam} from '../middleware/auth.js';
import {requirePermission} from '../middleware/permissions.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import Note from '../models/Note.js';
import Report from '../models/Report.js';
import Repository from '../models/Repository.js';
import FileMetric from '../models/FileMetric.js';
import GitHubEvent from '../models/GitHubEvent.js';
const router=express.Router();router.use(auth, requireTeam, requirePermission('analytics.view'));
router.get('/',async(req,res,next)=>{try{
 const team=req.user.team?._id;
 const since30d=new Date(Date.now()-30*24*60*60*1000);
 const [projects,tasks,notes,reports,repos,files,members,ghEvents]=await Promise.all([
 Project.find({team}).select('name status').limit(100).lean(),
 Task.find({team}).select('title status priority project assignee blockedBy createdAt updatedAt').limit(400).lean(),
 Note.find({team}).select('title category content projectId linkedTaskIds linkedNoteIds linkedReportIds linkedFilePaths linkedGithubRefs createdAt').limit(400).lean(),
 Report.find({team}).select('title format projectId createdAt').limit(200).lean(),
 Repository.find({team}).select('name fullName url project lastSynced recentCommits30d commitCount openPullRequests openIssues').limit(150).lean(),
 FileMetric.find({team}).select('path healthScore flags repository project').sort({healthScore:1}).limit(700).lean(),
 User.find({team}).select('name role').limit(150).lean(),
 GitHubEvent.find({team,receivedAt:{$gte:since30d}}).select('receivedAt eventType').limit(500).lean()]);
 const nodes=[],edges=[];
 const filesByPath=new Map();
 for(const f of files){if(f.path){if(!filesByPath.has(f.path))filesByPath.set(f.path,[]);filesByPath.get(f.path).push(f);}}
 const reposByRef=new Map();
 for(const r of repos){for(const ref of [r.fullName,r.url]){if(ref){if(!reposByRef.has(ref))reposByRef.set(ref,[]);reposByRef.get(ref).push(r);}}}
 const add=(type,obj,label,extra={})=>nodes.push({id:`${type}:${obj._id}`,type,label:String(label||'Untitled').slice(0,120),entityId:String(obj._id),projectId:String(obj.projectId||obj.project||''),...extra});
 const edge=(source,target,type)=>{if(source&&target)edges.push({id:`${source}->${target}:${type}`,source,target,type})};
 projects.forEach(x=>add('project',x,x.name,{status:x.status}));
 members.forEach(x=>add('member',x,x.name,{status:x.role}));
 tasks.forEach(x=>{add('task',x,x.title,{status:x.status,priority:x.priority});edge(x.project&&`project:${x.project}`,`task:${x._id}`,'contains');edge(x.assignee&&`member:${x.assignee}`,`task:${x._id}`,'tracks');(x.blockedBy||[]).forEach(t=>edge(`task:${t}`,`task:${x._id}`,'blocks'));
 if(['high','critical'].includes(x.priority)&&x.status!=='done'){
 const id=`risk:task-${x._id}`;nodes.push({id,type:'risk',label:`${x.priority} priority: ${x.title}`.slice(0,120),entityId:String(x._id),projectId:String(x.project||''),status:'open',severity:x.priority});edge(id,`task:${x._id}`,'risks')}
 });
 notes.forEach(x=>{add('note',x,x.title,{category:x.category,content:x.content?.slice(0,3000)});edge(x.projectId&&`project:${x.projectId}`,`note:${x._id}`,'documents');(x.linkedTaskIds||[]).forEach(t=>edge(`note:${x._id}`,`task:${t}`,'links_to'));(x.linkedNoteIds||[]).forEach(n=>edge(`note:${x._id}`,`note:${n}`,'links_to'));(x.linkedReportIds||[]).forEach(n=>edge(`note:${x._id}`,`report:${n}`,'summarizes'));
 (x.linkedFilePaths||[]).forEach(p=>(filesByPath.get(p)||[]).forEach(f=>edge(`note:${x._id}`,`file:${f._id}`,'documents')));
 (x.linkedGithubRefs||[]).forEach(ref=>(reposByRef.get(ref)||[]).forEach(r=>edge(`note:${x._id}`,`github:${r._id}`,'links_to')))
 });
 reports.forEach(x=>{add('report',x,x.title,{format:x.format});edge(x.projectId&&`project:${x.projectId}`,`report:${x._id}`,'documents')});
 repos.forEach(x=>{add('github',x,x.fullName,{status:x.lastSynced?'synced':'pending',url:x.url});edge(x.project&&`project:${x.project}`,`github:${x._id}`,'tracks')});
 files.forEach(x=>{add('file',x,x.path,{status:x.healthScore<60?'at-risk':x.healthScore<80?'attention':'healthy',healthScore:x.healthScore,flags:x.flags,path:x.path,repositoryId:String(x.repository)});edge(`github:${x.repository}`,`file:${x._id}`,'contains');if(x.project)edge(`project:${x.project}`,`file:${x._id}`,'tracks');if(x.healthScore<60){const id=`risk:file-${x._id}`;nodes.push({id,type:'risk',label:`File risk: ${x.path}`.slice(0,120),entityId:String(x._id),projectId:String(x.project||''),status:'open'});edge(id,`file:${x._id}`,'risks')}});
 const ids=new Set(nodes.map(n=>n.id));const validEdges=edges.filter(e=>ids.has(e.source)&&ids.has(e.target));
 const projectId=String(req.query.projectId||'');const type=String(req.query.type||'');const search=String(req.query.search||'').toLowerCase().slice(0,120);
 const visible=nodes.filter(n=>(!projectId||n.projectId===projectId||n.type==='project'&&n.entityId===projectId)&&(!type||n.type===type)&&(!search||n.label.toLowerCase().includes(search)));
 const visibleIds=new Set(visible.map(n=>n.id));
 // Build 30-day day-by-day work series and entity comparison breakdowns from real workspace records.
 const dayMap=new Map();
 for(let d=29;d>=0;d--){
  const dt=new Date(Date.now()-d*24*60*60*1000);
  const key=dt.toISOString().slice(0,10);
  dayMap.set(key,{date:key,label:dt.toLocaleDateString('en-US',{month:'short',day:'numeric'}),tasksCreated:0,tasksDone:0,notesReports:0,githubEvents:0});
 }
 tasks.forEach(t=>{
  const cKey=t.createdAt?new Date(t.createdAt).toISOString().slice(0,10):null;
  if(cKey&&dayMap.has(cKey))dayMap.get(cKey).tasksCreated+=1;
  if(t.status==='done'&&t.updatedAt){
   const uKey=new Date(t.updatedAt).toISOString().slice(0,10);
   if(dayMap.has(uKey))dayMap.get(uKey).tasksDone+=1;
  }
 });
 notes.forEach(n=>{const k=n.createdAt?new Date(n.createdAt).toISOString().slice(0,10):null;if(k&&dayMap.has(k))dayMap.get(k).notesReports+=1});
 reports.forEach(r=>{const k=r.createdAt?new Date(r.createdAt).toISOString().slice(0,10):null;if(k&&dayMap.has(k))dayMap.get(k).notesReports+=1});
 ghEvents.forEach(e=>{const k=e.receivedAt?new Date(e.receivedAt).toISOString().slice(0,10):null;if(k&&dayMap.has(k))dayMap.get(k).githubEvents+=1});

 const projectStats=new Map();
 const memberStats=new Map();
 const repoFileStats=new Map();
 tasks.forEach(t=>{
  const pid=String(t.project||'');
  if(pid){const ps=projectStats.get(pid)||{done:0,active:0,notes:0,files:0};if(t.status==='done')ps.done+=1;else ps.active+=1;projectStats.set(pid,ps);}
  const mid=String(t.assignee||'');
  if(mid){const ms=memberStats.get(mid)||{done:0,inProgress:0,todo:0};if(t.status==='done')ms.done+=1;else if(t.status==='in_progress'||t.status==='review')ms.inProgress+=1;else if(t.status==='todo')ms.todo+=1;memberStats.set(mid,ms);}
 });
 notes.forEach(n=>{const pid=String(n.projectId||'');if(pid){const ps=projectStats.get(pid)||{done:0,active:0,notes:0,files:0};ps.notes+=1;projectStats.set(pid,ps);}});
 files.forEach(f=>{
  const pid=String(f.project||'');if(pid){const ps=projectStats.get(pid)||{done:0,active:0,notes:0,files:0};ps.files+=1;projectStats.set(pid,ps);}
  const rid=String(f.repository||'');if(rid){const rs=repoFileStats.get(rid)||{healthyFiles:0,riskFiles:0};if(f.healthScore>=80)rs.healthyFiles+=1;else if(f.healthScore<60)rs.riskFiles+=1;repoFileStats.set(rid,rs);}
 });

 const projectComparison=projects.map(p=>{const ps=projectStats.get(String(p._id))||{done:0,active:0,notes:0,files:0};return {name:p.name.slice(0,22),...ps};});
 const memberComparison=members.map(m=>{const ms=memberStats.get(String(m._id))||{done:0,inProgress:0,todo:0};return {name:m.name.slice(0,20),...ms};});
 const repoComparison=repos.map(r=>{const rs=repoFileStats.get(String(r._id))||{healthyFiles:0,riskFiles:0};return {name:r.name.slice(0,22),commits:r.recentCommits30d??r.commitCount??0,openPRs:r.openPullRequests||0,openIssues:r.openIssues||0,...rs};});

 res.json({
  success:true,
  nodes:visible,
  edges:validEdges.filter(e=>visibleIds.has(e.source)&&visibleIds.has(e.target)),
  projects:projects.map(p=>({id:String(p._id),name:p.name})),
  analytics:{
   daily:[...dayMap.values()],
   projects:projectComparison,
   members:memberComparison,
   repositories:repoComparison,
   statuses:[
    {name:'To Do',value:tasks.filter(t=>t.status==='todo').length},
    {name:'In Progress',value:tasks.filter(t=>t.status==='in_progress').length},
    {name:'Review',value:tasks.filter(t=>t.status==='review').length},
    {name:'Done',value:tasks.filter(t=>t.status==='done').length},
   ],
   priorities:[
    {name:'Low',value:tasks.filter(t=>t.priority==='low').length},
    {name:'Medium',value:tasks.filter(t=>t.priority==='medium').length},
    {name:'High',value:tasks.filter(t=>t.priority==='high').length},
    {name:'Critical',value:tasks.filter(t=>t.priority==='critical').length},
   ],
   entities:[
    {name:'Projects',value:projects.length},
    {name:'Tasks',value:tasks.length},
    {name:'Members',value:members.length},
    {name:'Repos',value:repos.length},
    {name:'Files',value:files.length},
    {name:'Notes',value:notes.length},
    {name:'Reports',value:reports.length},
   ],
  },
 });
}catch(e){next(e)}});
export default router;
