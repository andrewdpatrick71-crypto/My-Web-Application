import {
  AlertCircle,
  Check,
  ChevronRight,
  Download,
  FileEdit,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WRITING_LANGUAGES, WRITING_TONES } from '../data/toolsCatalog';
import { runLongFormStepApi } from '../lib/apiClient';
import {
  computeWordAndCharCounts,
  exportAsDocx,
  exportAsPdf,
  exportAsTxt,
  markdownToHtml,
} from '../lib/exportUtils';
import type { ContentTone, LongFormOutlineSection } from '../types/writecraft';

const WORD_COUNT_PRESETS = [500, 1000, 1500, 2000, 3000];

export const LongFormWizard: React.FC = () => {
  const { settings, createDocument, openDocumentInEditor, recordGeneration, isOnline } =
    useWorkspace();

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [topic, setTopic] = useState('');
  const [primaryKeyword, setPrimaryKeyword] = useState('');
  const [secondaryKeywords, setSecondaryKeywords] = useState('');
  const [audience, setAudience] = useState('Professionals & decision-makers');
  const [language, setLanguage] = useState(settings.defaultLanguage);
  const [tone, setTone] = useState<ContentTone>(settings.defaultTone);
  const [targetWordCount, setTargetWordCount] = useState<number>(1500);
  const [customCountMode, setCustomCountMode] = useState(false);

  const [titleOptions, setTitleOptions] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState('');
  const [outline, setOutline] = useState<LongFormOutlineSection[]>([]);
  const [outlineApproved, setOutlineApproved] = useState(false);

  const [introduction, setIntroduction] = useState('');
  const [conclusion, setConclusion] = useState('');
  const [optimizedMarkdown, setOptimizedMarkdown] = useState('');

  const [loadingLabel, setLoadingLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const assembledMarkdown = useMemo(() => {
    if (optimizedMarkdown.trim()) return optimizedMarkdown;
    const parts: string[] = [];
    if (selectedTitle.trim()) parts.push(`# ${selectedTitle.trim()}`);
    if (introduction.trim()) parts.push(introduction.trim());
    for (const sec of outline) {
      if (sec.content?.trim()) {
        parts.push(sec.content.trim());
      }
    }
    if (conclusion.trim()) parts.push(conclusion.trim());
    return parts.join('\n\n');
  }, [conclusion, introduction, optimizedMarkdown, outline, selectedTitle]);

  const counts = useMemo(
    () => computeWordAndCharCounts(assembledMarkdown),
    [assembledMarkdown]
  );

  const handleGenerateTitles = async () => {
    if (!topic.trim() || !primaryKeyword.trim()) {
      setErrorMsg('Please enter both an article topic and a primary keyword.');
      return;
    }
    if (!isOnline) {
      setErrorMsg('An active internet connection is required for AI generation.');
      return;
    }
    setLoadingLabel('Generating SEO-friendly article titles...');
    setErrorMsg(null);
    try {
      const res = await runLongFormStepApi({
        step: 'titles',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        model: settings.preferredModel,
      });
      const list = res.titles || [];
      setTitleOptions(list);
      if (list.length > 0 && !selectedTitle) {
        setSelectedTitle(list[0]);
      }
      setStep(2);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate titles.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleGenerateOutline = async () => {
    if (!selectedTitle.trim()) {
      setErrorMsg('Select or write an article title first.');
      return;
    }
    setLoadingLabel('Building structured article outline...');
    setErrorMsg(null);
    try {
      const res = await runLongFormStepApi({
        step: 'outline',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        selectedTitle,
        model: settings.preferredModel,
      });
      const sections = (res.sections || []).map((s, idx) => ({
        id: `sec_${Date.now()}_${idx}`,
        heading: s.heading,
        subheadings: s.subheadings || [],
        notes: s.notes || '',
        targetWords: s.targetWords || 250,
        content: '',
      }));
      setOutline(sections);
      setOutlineApproved(false);
      setStep(3);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate outline.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleGenerateIntro = async () => {
    setLoadingLabel('Writing article introduction...');
    setErrorMsg(null);
    try {
      const res = await runLongFormStepApi({
        step: 'intro',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        selectedTitle,
        outline: outline.map(({ heading, subheadings, notes, targetWords }) => ({
          heading,
          subheadings,
          notes,
          targetWords,
        })),
        model: settings.preferredModel,
      });
      setIntroduction(res.content || '');
      setOptimizedMarkdown('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate introduction.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleGenerateSection = async (idx: number) => {
    const sec = outline[idx];
    if (!sec) return;
    setLoadingLabel(`Drafting section ${idx + 1} of ${outline.length}: ${sec.heading}`);
    setErrorMsg(null);
    const prevSummary = outline
      .slice(0, idx)
      .map((s) => `${s.heading}: ${(s.content || '').slice(0, 260)}`)
      .join('\n');

    try {
      const res = await runLongFormStepApi({
        step: 'section',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        selectedTitle,
        outline: outline.map(({ heading, subheadings, notes, targetWords }) => ({
          heading,
          subheadings,
          notes,
          targetWords,
        })),
        sectionIndex: idx,
        previousSectionsSummary: prevSummary,
        model: settings.preferredModel,
      });
      setOutline((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, content: res.content || '' } : item))
      );
      setOptimizedMarkdown('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Failed to generate section ${idx + 1}.`);
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleGenerateConclusion = async () => {
    setLoadingLabel('Writing article conclusion...');
    setErrorMsg(null);
    try {
      const res = await runLongFormStepApi({
        step: 'conclusion',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        selectedTitle,
        outline: outline.map(({ heading, subheadings, notes, targetWords }) => ({
          heading,
          subheadings,
          notes,
          targetWords,
        })),
        model: settings.preferredModel,
      });
      setConclusion(res.content || '');
      setOptimizedMarkdown('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate conclusion.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleGenerateCompleteArticle = async () => {
    if (!isOnline) {
      setErrorMsg('An internet connection is required to generate sections.');
      return;
    }
    setErrorMsg(null);

    try {
      // Intro
      let currentIntro = introduction;
      if (!currentIntro.trim()) {
        setLoadingLabel('Step 1: Writing article introduction...');
        const introRes = await runLongFormStepApi({
          step: 'intro',
          topic,
          primaryKeyword,
          secondaryKeywords,
          audience,
          language,
          tone,
          targetWordCount,
          selectedTitle,
          outline: outline.map(({ heading, subheadings, notes, targetWords }) => ({
            heading,
            subheadings,
            notes,
            targetWords,
          })),
          model: settings.preferredModel,
        });
        currentIntro = introRes.content || '';
        setIntroduction(currentIntro);
      }

      // Sections sequentially
      const updatedOutline = [...outline];
      for (let i = 0; i < updatedOutline.length; i++) {
        if (updatedOutline[i].content?.trim()) continue;
        setLoadingLabel(
          `Writing section ${i + 1} of ${updatedOutline.length}: ${updatedOutline[i].heading}`
        );
        const prevSummary = updatedOutline
          .slice(0, i)
          .map((s) => `${s.heading}: ${(s.content || '').slice(0, 240)}`)
          .join('\n');

        const secRes = await runLongFormStepApi({
          step: 'section',
          topic,
          primaryKeyword,
          secondaryKeywords,
          audience,
          language,
          tone,
          targetWordCount,
          selectedTitle,
          outline: updatedOutline.map(({ heading, subheadings, notes, targetWords }) => ({
            heading,
            subheadings,
            notes,
            targetWords,
          })),
          sectionIndex: i,
          previousSectionsSummary: prevSummary,
          model: settings.preferredModel,
        });
        updatedOutline[i] = { ...updatedOutline[i], content: secRes.content || '' };
        setOutline([...updatedOutline]);
      }

      // Conclusion
      if (!conclusion.trim()) {
        setLoadingLabel('Writing article conclusion...');
        const concRes = await runLongFormStepApi({
          step: 'conclusion',
          topic,
          primaryKeyword,
          secondaryKeywords,
          audience,
          language,
          tone,
          targetWordCount,
          selectedTitle,
          outline: updatedOutline.map(({ heading, subheadings, notes, targetWords }) => ({
            heading,
            subheadings,
            notes,
            targetWords,
          })),
          model: settings.preferredModel,
        });
        setConclusion(concRes.content || '');
      }

      setOptimizedMarkdown('');
      setStep(5);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Section generation interrupted.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleOptimizeArticle = async () => {
    if (!assembledMarkdown.trim()) return;
    setLoadingLabel('Optimizing headings, keyword placement, and transitions...');
    setErrorMsg(null);
    try {
      const res = await runLongFormStepApi({
        step: 'optimize',
        topic,
        primaryKeyword,
        secondaryKeywords,
        audience,
        language,
        tone,
        targetWordCount,
        fullDraftMarkdown: assembledMarkdown,
        model: settings.preferredModel,
      });
      if (res.content) {
        setOptimizedMarkdown(res.content);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Optimization failed.');
    } finally {
      setLoadingLabel(null);
    }
  };

  const handleSaveAndOpenEditor = async (openInEditor: boolean) => {
    if (!assembledMarkdown.trim()) return;
    const docItem = await createDocument({
      title: selectedTitle || topic || 'Long-Form Article',
      markdown: assembledMarkdown,
      category: 'Blog & Article Writing',
      toolId: 'long-form-workflow',
    });
    await recordGeneration({
      toolId: 'long-form-workflow',
      toolName: 'Long-Form AI Article Writer',
      category: 'Blog & Article Writing',
      promptSummary: `${selectedTitle || topic} (${primaryKeyword})`,
      outputs: [assembledMarkdown.slice(0, 60000)],
      wordCount: counts.wordCount,
      charCount: counts.charCount,
      language,
      tone,
    });
    if (openInEditor) {
      openDocumentInEditor(docItem.id);
    }
  };

  const stepsNav = [
    { num: 1 as const, label: '01. Topic & Brief' },
    { num: 2 as const, label: '02. SEO Title' },
    { num: 3 as const, label: '03. Outline' },
    { num: 4 as const, label: '04. Section Writer' },
    { num: 5 as const, label: '05. Polish & Export' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Long-Form AI Article Writer
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Structured multi-step workflow supporting 500 to 3,000+ word articles section by section.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Current Draft: {counts.wordCount.toLocaleString()} / {targetWordCount.toLocaleString()} words
        </div>
      </div>

      {/* Step Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {stepsNav.map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
              step === s.num
                ? 'bg-indigo-700 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3.5 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loadingLabel && (
        <div className="rounded-lg border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/40 p-3.5 text-xs text-indigo-800 dark:text-indigo-200 flex items-center gap-2.5">
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          <span>{loadingLabel}</span>
        </div>
      )}

      {/* Step 1: Topic, Keywords, Audience, Settings */}
      {step === 1 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Article Topic or Working Concept
              </label>
              <input
                type="text"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., How B2B SaaS teams build reliable customer onboarding workflows"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Primary SEO Keyword
              </label>
              <input
                type="text"
                value={primaryKeyword}
                onChange={(e) => setPrimaryKeyword(e.target.value)}
                placeholder="e.g., SaaS customer onboarding"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Secondary Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={secondaryKeywords}
                onChange={(e) => setSecondaryKeywords(e.target.value)}
                placeholder="e.g., user activation, onboarding checklist, time to value"
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Target Audience
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                >
                  {WRITING_LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as ContentTone)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                >
                  {WRITING_TONES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Target Article Word Count
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {WORD_COUNT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setCustomCountMode(false);
                    setTargetWordCount(preset);
                  }}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg tabular-nums transition-colors ${
                    !customCountMode && targetWordCount === preset
                      ? 'bg-indigo-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {preset.toLocaleString()} words
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCustomCountMode(true)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors ${
                  customCountMode
                    ? 'bg-indigo-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Custom
              </button>
              {customCountMode && (
                <input
                  type="number"
                  min={300}
                  max={6000}
                  step={100}
                  value={targetWordCount}
                  onChange={(e) => setTargetWordCount(Number(e.target.value) || 1200)}
                  className="w-28 px-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg tabular-nums"
                />
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={!!loadingLabel}
              onClick={handleGenerateTitles}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
            >
              <span>Generate SEO Titles</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Select or Edit Title */}
      {step === 2 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Choose or Customize Article Title
            </h2>
            <button
              type="button"
              disabled={!!loadingLabel}
              onClick={handleGenerateTitles}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              Regenerate Titles
            </button>
          </div>

          {titleOptions.length > 0 && (
            <div className="space-y-2">
              {titleOptions.map((t, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedTitle(t)}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 ${
                    selectedTitle === t
                      ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-slate-900 dark:text-slate-100 font-medium'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{t}</span>
                  {selectedTitle === t && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Final Selected Title
            </label>
            <input
              type="text"
              value={selectedTitle}
              onChange={(e) => setSelectedTitle(e.target.value)}
              placeholder="Enter or refine your article headline..."
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div className="flex justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900"
            >
              &larr; Back
            </button>
            <button
              type="button"
              disabled={!!loadingLabel}
              onClick={handleGenerateOutline}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
            >
              <span>Generate Detailed Outline</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Edit & Approve Outline */}
      {step === 3 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Edit &amp; Approve Article Outline
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Adjust section headings, subheadings, or word targets before writing.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setOutline((prev) => [
                    ...prev,
                    {
                      id: `sec_${Date.now()}`,
                      heading: 'New Section Heading',
                      subheadings: ['Key takeaway'],
                      notes: '',
                      targetWords: 250,
                      content: '',
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Section</span>
              </button>
              <button
                type="button"
                disabled={!!loadingLabel}
                onClick={handleGenerateOutline}
                className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline px-2"
              >
                Regenerate Outline
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {outline.map((sec, idx) => (
              <div
                key={sec.id}
                className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/50"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    Section {idx + 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span>Target words:</span>
                      <input
                        type="number"
                        min={80}
                        max={1200}
                        step={50}
                        value={sec.targetWords}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 200;
                          setOutline((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, targetWords: val } : item))
                          );
                        }}
                        className="w-20 px-2 py-1 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setOutline((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-slate-400 hover:text-red-600 rounded"
                      aria-label={`Delete section ${idx + 1}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOutline((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, heading: val } : item))
                    );
                  }}
                  className="w-full px-3 py-2 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                />

                <input
                  type="text"
                  value={sec.subheadings.join(' | ')}
                  onChange={(e) => {
                    const subs = e.target.value.split('|').map((s) => s.trim());
                    setOutline((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, subheadings: subs } : item))
                    );
                  }}
                  placeholder="Subheadings separated by |"
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-600 dark:text-slate-300"
                />

                <textarea
                  rows={2}
                  value={sec.notes}
                  onChange={(e) => {
                    const val = e.target.value;
                    setOutline((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, notes: val } : item))
                    );
                  }}
                  placeholder="Key points or angle notes for this section..."
                  className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              &larr; Back to Title
            </button>
            <button
              type="button"
              onClick={() => {
                setOutlineApproved(true);
                setStep(4);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Approve Outline &amp; Write Sections</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Section-by-Section Generation */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Section-by-Section Article Builder
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {outlineApproved ? 'Outline approved.' : 'Drafting sections.'} Generate individually
                or run the full multi-request sequence automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!!loadingLabel}
                onClick={handleGenerateCompleteArticle}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>Generate Remaining Sections</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(5)}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
              >
                Review Full Draft &rarr;
              </button>
            </div>
          </div>

          {/* Introduction Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Introduction
              </h3>
              <button
                type="button"
                disabled={!!loadingLabel}
                onClick={handleGenerateIntro}
                className="px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md"
              >
                {introduction.trim() ? 'Regenerate Intro' : 'Generate Intro'}
              </button>
            </div>
            <textarea
              rows={4}
              value={introduction}
              onChange={(e) => {
                setIntroduction(e.target.value);
                setOptimizedMarkdown('');
              }}
              placeholder="Click Generate Intro or write your introduction..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg leading-relaxed"
            />
          </div>

          {/* Body Sections */}
          {outline.map((sec, idx) => (
            <div
              key={sec.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {idx + 1}. {sec.heading}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Target ~{sec.targetWords} words ·{' '}
                    {computeWordAndCharCounts(sec.content || '').wordCount} written
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!!loadingLabel}
                  onClick={() => handleGenerateSection(idx)}
                  className="px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md"
                >
                  {sec.content?.trim() ? 'Regenerate Section' : 'Generate Section'}
                </button>
              </div>
              <textarea
                rows={7}
                value={sec.content || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setOutline((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, content: val } : item))
                  );
                  setOptimizedMarkdown('');
                }}
                placeholder="Click Generate Section to draft this section with Gemini..."
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg leading-relaxed"
              />
            </div>
          ))}

          {/* Conclusion Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Conclusion
              </h3>
              <button
                type="button"
                disabled={!!loadingLabel}
                onClick={handleGenerateConclusion}
                className="px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 rounded-md"
              >
                {conclusion.trim() ? 'Regenerate Conclusion' : 'Generate Conclusion'}
              </button>
            </div>
            <textarea
              rows={4}
              value={conclusion}
              onChange={(e) => {
                setConclusion(e.target.value);
                setOptimizedMarkdown('');
              }}
              placeholder="Click Generate Conclusion..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg leading-relaxed"
            />
          </div>
        </div>
      )}

      {/* Step 5: Optimize, Open in Editor, Save & Export */}
      {step === 5 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Final Article Review &amp; Export
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {counts.wordCount.toLocaleString()} words · {counts.charCount.toLocaleString()}{' '}
                characters
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!!loadingLabel || !assembledMarkdown.trim()}
                onClick={handleOptimizeArticle}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 rounded-lg"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Optimize Flow &amp; SEO</span>
              </button>
              <button
                type="button"
                disabled={!assembledMarkdown.trim()}
                onClick={() => handleSaveAndOpenEditor(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                <FileEdit className="w-3.5 h-3.5" />
                <span>Open in Advanced Editor</span>
              </button>
            </div>
          </div>

          <textarea
            rows={18}
            value={assembledMarkdown}
            onChange={(e) => setOptimizedMarkdown(e.target.value)}
            className="w-full px-4 py-3 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg leading-relaxed font-sans"
          />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              &larr; Back to Sections
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!assembledMarkdown.trim()}
                onClick={() => handleSaveAndOpenEditor(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <span>Save to Library</span>
              </button>
              <button
                type="button"
                disabled={!assembledMarkdown.trim()}
                onClick={() => exportAsTxt(selectedTitle || topic, assembledMarkdown)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>TXT</span>
              </button>
              <button
                type="button"
                disabled={!assembledMarkdown.trim()}
                onClick={() =>
                  exportAsDocx(selectedTitle || topic, markdownToHtml(assembledMarkdown))
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>DOCX</span>
              </button>
              <button
                type="button"
                disabled={!assembledMarkdown.trim()}
                onClick={() => exportAsPdf(selectedTitle || topic, assembledMarkdown)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
