export type Units = {weightUnit?:'kg'|'lb',distanceUnit?:'km'|'mi'|'m'}
export type Options = {before?:Units,after?:Units,aliases?:Record<string,string>}
type Summary = {format:'Strong'|'Hevy',sets:number,sessions:number}
export type SetRecord = {day:string,exercise:string,record:number,reps:number|null,kg:number|null,meters:number|null,seconds:number|null}
export type Issue = {kind:'changed'|'missing'|'extra',day:string,exercise:string,before:SetRecord|null,after:SetRecord|null} |
  {kind:'sessions',day:string,before:(number|null)[],after:(number|null)[]}
export function parseWorkout(csv:string,options?:Units):{format:Summary['format'],sets:SetRecord[],sessions:{day:string,seconds:number|null}[]}
export function compareWorkouts(before:string,after:string,options?:Options):{before:Summary,after:Summary,matched:number,uncheckedDays:number,issues:Issue[]}
