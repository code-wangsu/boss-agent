<script setup lang="ts">
import {onMounted,onUnmounted,useTemplateRef,watch} from 'vue';
import {monaco,language} from '../editor';
const props=withDefaults(defineProps<{path:string;value:string;before?:string;diff?:boolean;readOnly?:boolean;theme:string}>(),{diff:false,readOnly:false});
const emit=defineEmits<{'update:value':[value:string];save:[]}>();
const container=useTemplateRef<HTMLDivElement>('container');
let editor:monaco.editor.IStandaloneCodeEditor|monaco.editor.IStandaloneDiffEditor;
let original:monaco.editor.ITextModel|undefined,modified:monaco.editor.ITextModel|undefined;
function color(){monaco.editor.setTheme(props.theme==='mint'?'vs':props.theme==='dark'?'vs-dark':'wangsu-blue');}
function models(){original?.dispose();modified?.dispose();modified=monaco.editor.createModel(props.value,language(props.path));if(props.diff){original=monaco.editor.createModel(props.before||'',language(props.path));(editor as monaco.editor.IStandaloneDiffEditor).setModel({original,modified});}else{(editor as monaco.editor.IStandaloneCodeEditor).setModel(modified);}modified.onDidChangeContent(()=>{if(!props.readOnly)emit('update:value',modified!.getValue());});}
onMounted(()=>{if(!container.value)return;const options={automaticLayout:true,fontSize:13,lineHeight:23,fontFamily:'Consolas, Menlo, monospace',minimap:{enabled:false},scrollBeyondLastLine:false,readOnly:props.readOnly,padding:{top:20,bottom:20},tabSize:2};editor=props.diff?monaco.editor.createDiffEditor(container.value,{...options,renderSideBySide:true,originalEditable:false}):monaco.editor.create(container.value,options);models();color();if(!props.diff)(editor as monaco.editor.IStandaloneCodeEditor).addCommand(monaco.KeyMod.CtrlCmd|monaco.KeyCode.KeyS,()=>emit('save'));});
watch(()=>props.path,()=>{if(editor)models();});
watch(()=>[props.value,props.before],()=>{if(modified&&modified.getValue()!==props.value)modified.setValue(props.value);if(original&&original.getValue()!==(props.before||''))original.setValue(props.before||'');});
watch(()=>props.theme,color);
onUnmounted(()=>{editor?.dispose();original?.dispose();modified?.dispose();});
</script>
<template><div ref="container" class="monaco-surface" :aria-label="(diff?'修改差异：':'文件编辑器：')+path"/></template>
