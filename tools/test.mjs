import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const suites=readdirSync(new URL('../tests/',import.meta.url))
  .filter(name=>/\.(cjs|mjs)$/.test(name)&&name!=='expedition-harness.cjs').sort();
let failed=0;
for(const suite of suites){
  console.log('\n▶ '+suite);
  const result=spawnSync(process.execPath,['tests/'+suite],{cwd:root,stdio:'inherit',timeout:300000});
  if(result.status!==0){failed++;console.error('FAILED: '+suite+(result.error?' — '+result.error.message:''));}
}
console.log(`\n${suites.length-failed}/${suites.length} suites passed.`);
process.exitCode=failed?1:0;
