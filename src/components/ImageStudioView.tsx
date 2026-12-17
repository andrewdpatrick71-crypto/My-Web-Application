import { AlertCircle, Download, Image as ImageIcon, Loader2, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { enhanceImagePromptApi, generateImageApi } from '../lib/apiClient';

const USE_CASES = [
  'Blog Featured Image',
  'Social Media Creative',
  'Marketing Ad Visual',
  'Product Promotional Photo',
];

const VISUAL_STYLES = [
  'Editorial Photography',
  'Minimalist Studio Product Shot',
  'Modern Architectural Illustration',
  'Clean Corporate Lifestyle',
];

const ASPECT_RATIOS: Array<{ value: '16:9' | '1:1' | '4:3' | '3:4' | '9:16'; label: string }> = [
  { value: '16:9', label: '16:9 · Blog Hero / YouTube' },
  { value: '1:1', label: '1:1 · Instagram / LinkedIn' },
  { value: '4:3', label: '4:3 · Presentation / Article' },
  { value: '3:4', label: '3:4 · Pinterest / Portrait' },
  { value: '9:16', label: '9:16 · Stories / Reels' },
];

export const ImageStudioView: React.FC = () => {
  const { isOnline } = useWorkspace();
  const [prompt, setPrompt] = useState('');
  const [useCase, setUseCase] = useState(USE_CASES[0]);
  const [style, setStyle] = useState(VISUAL_STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '1:1' | '4:3' | '3:4' | '9:16'>('16:9');

  const [enhancing, setEnhancing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [gallery, setGallery] = useState<Array<{ url: string; prompt: string; ratio: string }>>([]);

  const handleEnhancePrompt = async () => {
    if (!prompt.trim()) {
      setErrorMsg('Enter a brief visual idea first so Gemini can expand it.');
      return;
    }
    setEnhancing(true);
    setErrorMsg(null);
    try {
      const res = await enhanceImagePromptApi({ idea: prompt, useCase, style });
      setPrompt(res.enhancedPrompt);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Prompt enhancement failed.');
    } finally {
      setEnhancing(false);
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    if (!isOnline) {
      setErrorMsg('Image generation requires an active internet connection.');
      return;
    }
    setGenerating(true);
    setErrorMsg(null);
    try {
      const res = await generateImageApi({ prompt, aspectRatio });
      setGallery((prev) => [{ url: res.imageDataUrl, prompt, ratio: aspectRatio }, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
          AI Image Studio
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Optional visual creation for blog headers, social creatives, and marketing visuals using
          Gemini image models (requires a billing-enabled Gemini API key in Secrets).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerateImage}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Creative Use Case
              </label>
              <select
                value={useCase}
                onChange={(e) => setUseCase(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {USE_CASES.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Visual Direction
              </label>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
              >
                {VISUAL_STYLES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Aspect Ratio
            </label>
            <select
              value={aspectRatio}
              onChange={(e) =>
                setAspectRatio(e.target.value as '16:9' | '1:1' | '4:3' | '3:4' | '9:16')
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
            >
              {ASPECT_RATIOS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Image Prompt
              </label>
              <button
                type="button"
                disabled={enhancing || !isOnline}
                onClick={handleEnhancePrompt}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline disabled:opacity-50"
              >
                {enhancing ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                <span>Enhance Prompt</span>
              </button>
            </div>
            <textarea
              rows={5}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe the subject, environment, lighting, and mood..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          {errorMsg && (
            <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={generating || !prompt.trim() || !isOnline}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Generating Image...</span>
              </>
            ) : (
              <>
                <ImageIcon className="w-4 h-4" />
                <span>Generate Visual</span>
              </>
            )}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-4">
          {gallery.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-2">
              <ImageIcon className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No generated visuals yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use Enhance Prompt to turn a short idea into an art-directed prompt, then generate
                and download PNGs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {gallery.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <img
                    src={item.url}
                    alt={item.prompt}
                    referrerPolicy="no-referrer"
                    className="w-full h-56 object-cover bg-slate-100 dark:bg-slate-950"
                  />
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                      {item.prompt}
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-xs text-slate-400 tabular-nums">{item.ratio}</span>
                      <a
                        href={item.url}
                        download={`writecraft-visual-${idx + 1}.png`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PNG</span>
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
