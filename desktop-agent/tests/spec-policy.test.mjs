import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {Workspace} from '../electron/workspace.mjs';
import {SpecPolicy} from '../electron/spec-policy.mjs';
const docs={proposal:'## Why\n目标\n## What Changes\n功能\n## Capabilities\n需求\n## Impact\n范围',design:'## Context\n上下文\n## Goals / Non-Goals\n范围\n## Decisions\n设计\n## Risks / Trade-offs\n风险',specs:'## ADDED Requirements\n### Requirement: Example\n系统 SHALL 满足要求。\n#### Scenario: Success\n- **WHEN** 输入有效\n- **THEN** 返回结果',tasks:'## 1. 实现\n- [ ] 1.1 实现并验证'};
async function fixture(){const root=await mkdtemp(path.join(os.tmpdir(),'wangsu-spec-'));const project=path.join(root,'project');await mkdir(project);const ws=new Workspace(path.join(root,'backup'));await ws.open(project);return {ws,policy:new SpecPolicy(ws),project};}
async function populate(policy,ws){const files=await policy.importFiles({slug:'example',artifacts:docs});const staged=await ws.stage(files);await ws.apply(staged.id);}
test('code generation requires explicit approval of valid spec documents',async()=>{const {ws,policy}=await fixture();await assert.rejects(()=>policy.assertApproved(),/批准/);await populate(policy,ws);assert.equal((await policy.status()).valid,true);await assert.rejects(()=>policy.assertApproved(),/批准/);await policy.approve();await policy.assertApproved();});
test('changing requirements or approved files invalidates approval',async()=>{const {ws,policy,project}=await fixture();await populate(policy,ws);await policy.approve();policy.revise('增加新需求');await assert.rejects(()=>policy.assertApproved(),/批准/);await policy.approve();await writeFile(path.join(project,'openspec/changes/example/tasks.md'),'- [ ] 重新设计');await assert.rejects(()=>policy.assertApproved(),/变化/);});
test('planning cannot modify application code and incomplete specs cannot approve',async()=>{const {policy}=await fixture();assert.throws(()=>policy.checkPlan([{path:'src/main.ts',content:'bad'}]),/业务代码/);await assert.rejects(()=>policy.approve(),/规范/);await assert.rejects(()=>policy.importFiles({slug:'../escape',artifacts:docs}),/变更/);});
