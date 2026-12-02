import {readFile,writeFile,mkdir} from "node:fs/promises";
import {migrate,serializeTurtle} from "./migrate.mjs";
const root=new URL("../",import.meta.url);
const source=await readFile(new URL("graphs/v30_query_projection.ttl",root),"utf8");
const mapping=JSON.parse(await readFile(new URL("mapping/mapping.json",root),"utf8"));
const result=migrate(source,mapping);
await mkdir(new URL("mapping/generated/",root),{recursive:true});
await writeFile(new URL("mapping/generated/standards-v30.ttl",root),serializeTurtle(result.graph,mapping));
await writeFile(new URL("mapping/generated/recovery-report.json",root),JSON.stringify(result.stats,null,2)+"\n");
// The legacy reconstruction is only a comparison artefact, not part of the standards-only model.
if(process.argv.includes("--compatibility"))await writeFile(new URL("mapping/generated/legacy-reconstruction.nt",root),result.compatibility);
console.log(JSON.stringify(result.stats,null,2));
