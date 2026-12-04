export interface Entry {name:string;path:string;kind:'directory'|'file';leaf:boolean;children?:Entry[]}
export interface Change {path:string;content:string;before:string;expected_sha256:string|null}
export interface Review {id:string;changes:Change[]}
export interface Message {role:'user'|'assistant';text:string}
export interface Project {root:string;name:string}
export interface Model {id:string;name:string;model:string}
export interface SpecState {slug:string;revision:number;approved:boolean;valid:boolean;errors:string[];files?:string[]}
declare global {interface Window {desktop:Record<string,(...args:any[])=>Promise<any>>;desktopEvents:{subscribe(callback:(value:any)=>void):()=>void}}}
