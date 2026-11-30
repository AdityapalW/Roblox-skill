import type { Project } from './project';

export function dimensions(project:Project,resolution:number){
  if(project.ratio==='1:1')return [resolution,resolution];
  const long=Math.round(resolution*16/9);
  return project.ratio==='9:16'?[resolution,long]:[long,resolution];
}
