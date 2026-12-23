import { mkdirSync } from 'node:fs';
import { AutoModelForSequenceClassification, AutoTokenizer, env } from '@huggingface/transformers';
import { ANSWER_MODEL } from '../server/crossEncoder';

const dir = process.argv[2] ?? process.env.ANSWER_MODEL_DIR ?? 'models';
mkdirSync(dir, { recursive: true });
env.cacheDir = dir;
await AutoTokenizer.from_pretrained(ANSWER_MODEL, { cache_dir: dir });
await AutoModelForSequenceClassification.from_pretrained(ANSWER_MODEL, { cache_dir: dir, dtype: 'q8' });
console.log(`answer model ready in ${dir}`);
