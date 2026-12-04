import * as monaco from 'monaco-editor/editor/editor.api.js';
import 'monaco-editor/editor/contrib/find/browser/findController';
import 'monaco-editor/editor/contrib/folding/browser/folding';
import 'monaco-editor/languages/definitions/python/register.js';
import 'monaco-editor/languages/definitions/javascript/register.js';
import 'monaco-editor/languages/definitions/typescript/register.js';
import 'monaco-editor/languages/definitions/markdown/register.js';
import 'monaco-editor/languages/definitions/html/register.js';
import 'monaco-editor/languages/definitions/css/register.js';
import 'monaco-editor/languages/definitions/yaml/register.js';
import 'monaco-editor/languages/definitions/shell/register.js';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';
Object.assign(self,{MonacoEnvironment:{getWorker(){return new EditorWorker();}}});
monaco.editor.defineTheme('wangsu-blue',{base:'vs-dark',inherit:true,rules:[],colors:{'editor.background':'#070e1d','editor.foreground':'#e8f0ff','editor.lineHighlightBackground':'#0e192d','editorLineNumber.foreground':'#6e83a6','editor.selectionBackground':'#2563eb44','editor.inactiveSelectionBackground':'#2563eb22','editorGutter.background':'#070e1d','diffEditor.insertedTextBackground':'#29b27d24','diffEditor.removedTextBackground':'#e25a6524'}});
export function language(path:string){return ({py:'python',js:'javascript',mjs:'javascript',cjs:'javascript',ts:'typescript',tsx:'typescript',jsx:'javascript',vue:'html',html:'html',css:'css',md:'markdown',yaml:'yaml',yml:'yaml',sh:'shell',json:'json'} as Record<string,string>)[path.split('.').at(-1)||'']||'plaintext';}
export {monaco};
