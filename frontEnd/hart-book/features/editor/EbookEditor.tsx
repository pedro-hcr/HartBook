'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { EditorNavbar } from './components/EditorNavbar';
import { EditorAiChatWidget, type EditorAiChatWidgetRef } from './components/EditorAiChatWidget';
import { Chapter, EbookProperties, ChatMessage } from '@/types/editor';
import { useSidebar } from './context/SidebarContext';
import { useChapterAutosave, type ChapterPatch, type SaveStatus } from './hooks/useChapterAutoSave';


import dynamic from 'next/dynamic';
import TitleElement from './components/TitleElement';

const INITIAL_PROPERTIES: EbookProperties = {
  tema: 'Tecnologia & Programação',
  publico: 'Desenvolvedores Sêniores',
  linguagem: 'Técnica / Didática',
  regras: 'Sem jargões desnecessários, focar em exemplos reais.',
  cores: 'Tema Dark (Azul e Cinza)',
};

const STATUS_TEXT: Record<SaveStatus, string> = {
  idle: 'Salvo automaticamente',
  pending: 'Alterações não salvas...',
  saving: 'Salvando...',
  saved: 'Salvo',
  error: 'Erro ao salvar. Tentaremos novamente',
};

const EditorBlockNote = dynamic(() => import('./components/EditorBlockNote'), {
  ssr: false,
  loading: () => <div className="min-h-[500px] animate-pulse bg-slate-50 rounded" />,
});

export function EbookEditor({ bookId, chapterId }: { bookId?: string; chapterId?: string }) {
  const { books, activeBookId, setActiveBookId, chapters, activeChapterId, setActiveChapterId, setChapters, setBookTitle } = useSidebar();
  const chatWidgetRef = useRef<EditorAiChatWidgetRef | null>(null);

  // #region: Efeitos para sincronizar bookId e chapterId com o estado global
  useEffect(() => {
    if (bookId) {
      const parsedBookId = Number(bookId);
      if (!isNaN(parsedBookId)) {
        if (activeBookId !== parsedBookId) {
          setActiveBookId(parsedBookId);
        }
        const currentBook = books.find((b) => b.id === parsedBookId);
        if (currentBook) {
          setTitle(currentBook.title);
          if (currentBook.metadata) {
            setProperties((prev) => ({
              ...prev,
              tema: currentBook.metadata?.customTheme || prev.tema,
              publico: currentBook.metadata?.targetAudience || prev.publico,
              linguagem: currentBook.metadata?.languageType || prev.linguagem,
            }));
          }
        }
      }
    }
  }, [bookId, activeBookId, books, setActiveBookId]);

  useEffect(() => {
    if (chapterId) {
      const parsedChapterId = Number(chapterId);
      
      if (!isNaN(parsedChapterId) && activeChapterId !== parsedChapterId) {
        setActiveChapterId(parsedChapterId);
      }
    }
  }, [chapterId, activeChapterId, setActiveChapterId]);

  // #endregion

  //TODO: Trazer título e conteúdo do capítulo do banco
  //TODO: Trazer o markdown pronto do banco
  //TODO: IA gerar conteúdo do capítulo e alterar o conteúdo do editor
  const [title, setTitle] = useState('O Guia Definitivo de Arquitetura de Software');
  const [properties, setProperties] = useState<EbookProperties>(INITIAL_PROPERTIES);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: 'ai',
      text: 'Olá! Sou seu assistente de escrita HartBook. Como posso ajudar com o seu capítulo hoje?',
    },
  ]);

  const activeChapter = chapters.find((c) => c.id === activeChapterId) || chapters[0];  

  //chat
  const handleSendMessage = useCallback((text: string) => {
    const userMsg: ChatMessage = { id: Date.now(), role: 'user', text };
    setChatMessages((prev) => [...prev, userMsg]);
  }, []);

  const handleExport = useCallback(() => {
    alert('Exportação iniciada! Gerando arquivos PDF, EPUB e MOBI a partir da sua obra.');
  }, []);

  const handleOptimisticUpdate = useCallback(
    (chapId: number, patch: ChapterPatch) => {
      setChapters((prev) => prev.map((c) => (c.id === chapId ? { ...c, ...patch } : c)));
    },
    [setChapters]
  );

  const { saveTitle, saveContent, status: saveStatus } = useChapterAutosave({
    ebookId: activeBookId,
    chapterId: activeChapterId,
    chapter: activeChapter,
    onOptimisticUpdate: handleOptimisticUpdate,
  });

  const targetChapterId = activeChapterId ?? (chapterId ? Number(chapterId) : null);
  const currentChapter = chapters.find((c) => c.id === targetChapterId);

  return (
    <div className="flex h-screen w-full bg-white font-sans text-slate-900 overflow-hidden selection:bg-indigo-100 relative">
      {/* Área Central: Navbar e Documento A4 */}
      <main className="flex-1 flex flex-col relative h-full bg-slate-100 shadow-[inset_0_0_15px_rgba(0,0,0,0.03)] z-0 min-w-0">
        <EditorNavbar
          bookTitle={title}
          chapterTitle={activeChapter?.title}
          onExport={handleExport}
          statusText={STATUS_TEXT[saveStatus]}
        />
        
        <div
          id="document-scroll-canvas"
          className="flex-1 overflow-y-auto w-full flex flex-col items-center py-12 scroll-smooth"
        >
          <article className="w-full max-w-[794px] min-h-[1123px] bg-white shadow-xl flex flex-col px-16 py-20 relative border border-slate-200/60 mb-12 rounded-sm">
            <TitleElement text={activeChapter?.title || 'Sem título'} onTitleChange={saveTitle} />

            {/* key força remontar o editor ao trocar de capítulo */}
            <div className="flex-1 -mx-[54px]">
              {currentChapter ? (
                <EditorBlockNote
                  key={currentChapter.id}
                  initialContent={currentChapter.content ?? ''}
                  onContentChange={saveContent}
                />
              ) : (
                <div className="min-h-[500px] animate-pulse bg-slate-50 rounded" />
              )}
            </div>
          </article>
        </div>

      </main>

      {/* AI Chat Widget - Floating button + expandable panel */}
      {/* <EditorAiChatWidget
        ref={chatWidgetRef}
        messages={chatMessages}
        onSendMessage={handleSendMessage}
      /> */}
    </div>
  )
}