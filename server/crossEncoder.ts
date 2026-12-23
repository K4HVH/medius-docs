import { join } from 'node:path';
import { AutoModelForSequenceClassification, AutoTokenizer, env } from '@huggingface/transformers';

export type Reranker = (query: string, passages: string[]) => Promise<number[]>;

export const ANSWER_MODEL = 'Xenova/ms-marco-MiniLM-L-6-v2';

let loading: Promise<Reranker> | null = null;

async function load(): Promise<Reranker> {
  env.cacheDir = process.env.ANSWER_MODEL_DIR || join(process.cwd(), 'models');
  env.allowRemoteModels = false;
  const tokenizer = await AutoTokenizer.from_pretrained(ANSWER_MODEL, { local_files_only: true });
  const model = await AutoModelForSequenceClassification.from_pretrained(ANSWER_MODEL, { dtype: 'q8', local_files_only: true });
  return async (query: string, passages: string[]) => {
    if (passages.length === 0) return [];
    const inputs = await tokenizer(Array(passages.length).fill(query), {
      text_pair: passages,
      padding: true,
      truncation: true,
    });
    const output = await model(inputs);
    return Array.from(output.logits.data as Float32Array);
  };
}

export function loadReranker(): Promise<Reranker> {
  if (!loading) {
    loading = load().catch((error) => {
      loading = null;
      throw error;
    });
  }
  return loading;
}
