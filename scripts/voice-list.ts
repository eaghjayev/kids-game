// Печатает все фразы и то, как их читать диктору. Запуск: npm run voice:list > phrases.json
import { allPhrases, spoken } from '../src/voice/phrases.ts';
console.log(JSON.stringify(allPhrases().map((key) => ({ key, text: spoken(key) })), null, 0));
