import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { FunctionsHttpError } from '@supabase/supabase-js';

import { supabase } from '@/data/supabase';
import type { AiReview } from '@/data/types';

const CV_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

const MAX_BYTES = 5 * 1024 * 1024;

async function errorMessage(e: unknown): Promise<string> {
  if (e instanceof FunctionsHttpError) {
    try {
      const body = await e.context.json();
      if (body?.error) return String(body.error);
    } catch {
      // fall through
    }
  }
  return e instanceof Error ? e.message : String(e);
}

/**
 * Let the user pick a PDF, Word or text CV and return its text.
 * Returns null if they cancel. Throws an Error with a message fit to show.
 */
export async function pickCvFile(): Promise<{ name: string; text: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: CV_TYPES, copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  if (asset.size && asset.size > MAX_BYTES) throw new Error('That file is over 5 MB. Export a smaller PDF and try again.');

  const isText = asset.mimeType === 'text/plain' || asset.name.toLowerCase().endsWith('.txt');
  if (isText) {
    const text = await (await fetch(asset.uri)).text();
    return { name: asset.name, text };
  }

  if (!supabase) throw new Error('Reading PDF and Word files needs the online service, which this build does not have. Paste the text instead.');

  const form = new FormData();
  if (Platform.OS === 'web' && asset.file) {
    form.append('file', asset.file, asset.name);
  } else {
    // React Native's FormData takes a { uri, name, type } object for files.
    form.append('file', { uri: asset.uri, name: asset.name, type: asset.mimeType ?? 'application/octet-stream' } as unknown as Blob);
  }

  const { data, error } = await supabase.functions.invoke<{ text: string }>('extract-cv', { body: form });
  if (error) throw new Error(await errorMessage(error));
  const text = data?.text?.trim() ?? '';
  if (text.split(/\s+/).length < 30) {
    throw new Error("Couldn't find enough text in that file. If it's a scanned image, paste the text instead.");
  }
  return { name: asset.name, text };
}

/** AI review: meaning-based requirement matching plus rewrite suggestions. Needs a signed-in user. */
export async function runAiReview(cv: string, job: string): Promise<AiReview> {
  if (!supabase) throw new Error('AI review needs the online service, which this build does not have.');
  const { data, error } = await supabase.functions.invoke<Omit<AiReview, 'created_at'>>('analyze', {
    body: { cv, job },
  });
  if (error) throw new Error(await errorMessage(error));
  if (!data) throw new Error('The AI review came back empty. Try again.');
  return { ...data, created_at: new Date().toISOString() };
}

export function fileTitle(name: string) {
  return name.replace(/\.(pdf|docx|txt)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Uploaded CV';
}
