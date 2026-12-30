// Arşiv verisinin tek dosyalık, özet değeriyle adlandırılmış anlık görüntüsü. Sayfa (dist/explorer.mjs) dist/data altını doğrudan okur.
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
manifest.snapshot={...manifest.snapshot,path:snapshotPath,sha256:sum,bytes:snapshot.length};
manifest.sourceSnapshotSha256=sum;
fs.writeFileSync(dir+snapshotPath,snapshot);
fs.writeFileSync(dir+'data-app-build.json',JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({reports:next.queries.archive.rows.length,annualObservations:next.queries.financials.rows.length,snapshotPath}));
