import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const data=Buffer.from(readFileSync(new URL('../assets/soundtrack.mp3.b64',import.meta.url),'utf8'),'base64');
const hash=createHash('sha256').update(data).digest('hex');
if(hash!=='f073edaaa478f2b7a5bcad106b877a3b267a1fa84ae12140d192d390f07bf3bc')throw new Error('Approved soundtrack checksum mismatch');
writeFileSync(new URL('../public/soundtrack-f073edaa.mp3',import.meta.url),data);
console.log('Verified approved soundtrack: '+data.length+' bytes');
