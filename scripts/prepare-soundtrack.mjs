import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const data=Buffer.from(readFileSync(new URL('../assets/soundtrack.mp3.b64',import.meta.url),'utf8'),'base64');
const hash=createHash('sha256').update(data).digest('hex');
if(hash!=='f4d4412f146d32fd9c915ac0957bf53f62247bd5abcf330d8957b97b84a54011')throw new Error('Approved soundtrack checksum mismatch');
writeFileSync(new URL('../public/soundtrack.mp3',import.meta.url),data);
console.log('Verified approved soundtrack: '+data.length+' bytes');
