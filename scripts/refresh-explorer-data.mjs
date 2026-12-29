// Refresh the separated archive data without rebuilding the deployed UI runtime.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';

const dir='dist/explore/';
const manifest=JSON.parse(fs.readFileSync(dir+'data-app-build.json','utf8'));
assert.equal(manifest.kind,'separate-data-v1');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const previous=fs.readFileSync(dir+manifest.snapshot.path);
assert.equal(digest(previous),manifest.snapshot.sha256);
const old=JSON.parse(previous);
const next=JSON.parse(fs.readFileSync('../hisse-atlasi-explorer-snapshot.json','utf8'));
assert.equal(next.surface,old.surface);
assert.deepEqual(Object.keys(next.queries),Object.keys(old.queries));
next.id=old.id;
next.buildStatus=old.buildStatus;
next.queries.archive.source.metricDefinitions[0].componentIds=old.queries.archive.source.metricDefinitions[0].componentIds;
const snapshot=Buffer.from(JSON.stringify(next));
const sum=digest(snapshot), snapshotPath=`snapshot.${sum}.json`;
const current=fs.readFileSync(dir+manifest.html.path);
assert.equal(digest(current),manifest.html.sha256);
let html=current.toString('utf8');
for(const [name,want,replacement] of [['data-app-snapshot-sha256',manifest.snapshot.sha256,sum],['data-app-local-snapshot',manifest.snapshot.path,snapshotPath]]){
 const tag=`<meta name="${name}" content="${want}">`;
 assert.equal(html.split(tag).length,2,`Unexpected snapshot binding: ${name}`);
 html=html.replace(tag,`<meta name="${name}" content="${replacement}">`);
}
const labels=fs.readFileSync('explorer-source/shared/i18n.mjs','utf8').split(/\r?\n/);
const anchor=labels.find(line=>line.startsWith("'Brüt fark vekili':"));
const supplement=labels.find(line=>line.startsWith("'Yönetim düzeltilmiş seyreltilmiş EPS':"));
assert(anchor&&supplement&&html.includes(anchor));
if(!html.includes(supplement))html=html.replace(anchor,`${anchor}\n${supplement}`);
const added=labels.find(line=>line.startsWith("'NYSE / ABD':"));
assert(added);
if(!html.includes(added))html=html.replace(anchor,`${added}\n${anchor}`);
const htmlBytes=Buffer.from(html);
manifest.html={...manifest.html,sha256:digest(htmlBytes),bytes:htmlBytes.length};
manifest.snapshot={...manifest.snapshot,path:snapshotPath,sha256:sum,bytes:snapshot.length};
manifest.sourceSnapshotSha256=sum;
fs.writeFileSync(dir+snapshotPath,snapshot);
fs.writeFileSync(dir+manifest.html.path,htmlBytes);
fs.writeFileSync(dir+'data-app-build.json',JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({reports:next.queries.archive.rows.length,annualObservations:next.queries.financials.rows.length,snapshotPath}));
