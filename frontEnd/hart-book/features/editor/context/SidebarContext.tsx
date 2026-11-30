'use client';

import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect, useRef, } from 'react';
import { Chapter, EbookMetadata } from '@/types/editor';
import { useRouter } from 'next/navigation';
import { EbookResponse, ChapterResponse } from '@/schemas/ebook.schema';
import { deleteEbook } from '../handlers/delete-ebook';

export interface Book {
  id: number;
  title: string;
  chapters: Chapter[];
  metadata?: EbookMetadata;
}

export type ActiveView = 'home' | 'books';

interface SidebarContextType {
  books: Book[];
  activeBookId: number | null;
  chapters: Chapter[];
  activeChapterId: number | null;
  bookTitle: string;
  activeView: ActiveView;
  setBooks: React.Dispatch<React.SetStateAction<Book[]>>;
  setActiveBookId: React.Dispatch<React.SetStateAction<number | null>>;
  setChapters: React.Dispatch<React.SetStateAction<Chapter[]>>;
  setActiveChapterId: React.Dispatch<React.SetStateAction<number | null>>;
  setBookTitle: React.Dispatch<React.SetStateAction<string>>;
  setActiveView: React.Dispatch<React.SetStateAction<ActiveView>>;
  handleDeleteBook: (id: number) => void;
  handleAddChapter: (targetBookId?: number) => void;
  handleDeleteChapter: (id: number, targetBookId?: number) => void;
  handleDuplicateChapter: (id: number, targetBookId?: number) => void;
  isCollapsed: boolean;
  setIsCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  toggleSidebar: () => void;
  isLoadingBooks: boolean;
  booksError: string | null;
  loadingChapterIds: number[];
  loadChapters: (bookId: number) => Promise<Chapter[]>;
  handleAddBook: (ebook: EbookResponse, chapters: ChapterResponse[]) => number; // nova assinatura
}

import { getEbooksByOrganization } from '@/features/editor/handlers/get-ebooks';
import { getChaptersByEbook } from '@/features/editor/handlers/get-chapters';
import { updateChapter } from '../handlers/update-chapter';
import { createChapter } from '../handlers/create-chapter';

const ebookToBook = (ebook: EbookResponse, chapters: Chapter[] = []): Book => ({
  id: ebook.id,
  title: ebook.title,
  chapters,
  metadata: {
    title: ebook.title,
    theme: ebook.theme,
    customTheme: ebook.customTheme,
    targetAudience: ebook.targetAudience,
    languageType: ebook.languageType,
    rules: ebook.rules ?? undefined,
    observations: ebook.observations ?? undefined,
  },
});

const toChapter = (c: ChapterResponse): Chapter => ({ id: c.id, title: c.title, content: c.content, position: c.position });

const SidebarContext = createContext<SidebarContextType | null>(null);

interface SidebarProviderProps {
  children: ReactNode;
  initialChapters?: Chapter[];
}

export function SidebarProvider({ children }: SidebarProviderProps) {
  const router = useRouter();

  const [activeBookId, setActiveBookId] = useState<number | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('books');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [isLoadingBooks, setIsLoadingBooks] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);
  const [loadingChapterIds, setLoadingChapterIds] = useState<number[]>([]);

  const chaptersRequestsRef = useRef<Map<number, Promise<Chapter[]>>>(new Map());

  // Livros da organização
  useEffect(() => {
    const organizationId = localStorage.getItem('organizationId');
    if (!organizationId) {
      setIsLoadingBooks(false);
      return;
    }

    let cancelled = false;
    getEbooksByOrganization(organizationId).then((result) => {
      if (cancelled) return;
      if (result.success) {
        // Mantém capítulos já carregados (ex.: livro criado antes do fetch terminar)
        setBooks((prev) =>
          result.ebooks.map((ebook) =>
            ebookToBook(ebook, prev.find((b) => b.id === ebook.id)?.chapters ?? [])
          )
        );
      } else {
        setBooksError(result.message);
      }
      setIsLoadingBooks(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Capítulos
  const loadChapters = useCallback((bookId: number): Promise<Chapter[]> => {
    const cached = chaptersRequestsRef.current.get(bookId);
    if (cached) return cached;

    setLoadingChapterIds((prev) => [...prev, bookId]);

    const request = getChaptersByEbook(bookId)
      .then((result) => {
        if (!result.success) {
          console.error('[Sidebar] Falha ao carregar capítulos:', result.message);
          chaptersRequestsRef.current.delete(bookId); // permite nova tentativa
          return [];
        }
        const chapters = result.chapters.map(toChapter);
        setBooks((prev) => prev.map((b) => (b.id === bookId ? { ...b, chapters } : b)));
        return chapters;
      })
      .finally(() => {
        setLoadingChapterIds((prev) => prev.filter((id) => id !== bookId));
      });

    chaptersRequestsRef.current.set(bookId, request);
    return request;
  }, []);

  // Livro ativo
  const activeBook = activeBookId !== null ? books.find((b) => b.id === activeBookId) : null;
  const chapters = activeBook ? activeBook.chapters : [];
  const bookTitle = activeBook ? activeBook.title : '';

  const toggleSidebar = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  const setBookTitle = useCallback((newTitle: string | React.SetStateAction<string>) => {
    if (activeBookId === null) return;
    setBooks((prevBooks) =>
      prevBooks.map((b) => {
        if (b.id === activeBookId) {
          const updatedTitle = typeof newTitle === 'function' ? newTitle(b.title) : newTitle;
          return { ...b, title: updatedTitle };
        }
        return b;
      })
    );
  }, [activeBookId]);

  const setChapters = useCallback((newChapters: Chapter[] | React.SetStateAction<Chapter[]>) => {
    if (activeBookId === null) return;
    setBooks((prevBooks) =>
      prevBooks.map((b) => {
        if (b.id === activeBookId) {
          const updated = typeof newChapters === 'function' ? newChapters(b.chapters) : newChapters;
          return { ...b, chapters: updated };
        }
        return b;
      })
    );
  }, [activeBookId]);

  // Adicionar novo Ebook
  const handleAddBook = useCallback((ebook: EbookResponse, initialChapters: ChapterResponse[]): number => {
    const chapters = initialChapters.map(toChapter);
    chaptersRequestsRef.current.set(ebook.id, Promise.resolve(chapters)); // já carregado
    setBooks((prev) => [...prev, ebookToBook(ebook, chapters)]);
    setActiveBookId(ebook.id);
    setActiveChapterId(chapters[0]?.id ?? null);
    return ebook.id;
  }, []);

  const handleDeleteBook = useCallback(async (bookIdToDelete: number) => {
    if (books.length <= 1) return;

    const result = await deleteEbook(bookIdToDelete);
    if (!result.success) {
      console.error(result.message);
      return;
    }

    setBooks((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((b) => b.id !== bookIdToDelete);
    });
    setActiveBookId((prevActive) => {
      if (prevActive === bookIdToDelete) {
        const remaining = books.filter((b) => b.id !== bookIdToDelete);
        const nextBook = remaining[0];
        if (nextBook) {
          setActiveChapterId(nextBook.chapters[0]?.id ?? null);
          return nextBook.id;
        }
        return null;
      }
      return prevActive;
    });
  }, [books]);

  // Adicionar capítulo a um livro
const handleAddChapter = useCallback(async (targetBookId?: number) => {

    const bookId = targetBookId ?? activeBookId;
    if (bookId === null) return;

    const targetBook = books.find((b) => b.id === bookId);

    const existingChapters = targetBook?.chapters ?? [];
    const nextPosition =
      existingChapters.length > 0
        ? Math.max(...existingChapters.map((c) => c.position ?? 0)) + 1
        : 1;

    const title = `Capítulo ${nextPosition}`;

    // Chama o backend (ex.: updateChapter ou um createChapter dedicado)
    const result = await createChapter(bookId, {
      title,
      content: 'Substitua este conteúdo pelo seu capítulo.',
      position: nextPosition,
    });

    console.log('Resultado da criação do capítulo:', result);
    if (!result.success) {
      console.error(result.message);
      return;
    }

    const newChapId =
      existingChapters.length > 0
        ? Math.max(...existingChapters.map((c) => c.id)) + 1
        : 1;

    const newChapter: Chapter = {
      id: result.newChapterId ?? newChapId, // idealmente usar o id retornado pelo backend, se a API devolver
      title,
      position: nextPosition,
      content: 'Substitua este conteúdo pelo seu capítulo.',
    };

    setBooks((prevBooks) =>
      prevBooks.map((b) =>
        b.id === bookId ? { ...b, chapters: [...b.chapters, newChapter] } : b
      )
    );
    if (bookId === activeBookId) {
      setActiveChapterId(newChapter.id);
    }
  }, [activeBookId, books]);

  const handleDeleteChapter = useCallback((id: number, targetBookId?: number) => {
    const bookId = targetBookId ?? activeBookId;
    if (bookId === null) return;
    setBooks((prevBooks) =>
      prevBooks.map((b) => {
        if (b.id === bookId) {
          if (b.chapters.length <= 1) return b;
          const remaining = b.chapters.filter((c) => c.id !== id);
          if (b.id === activeBookId && activeChapterId === id) {
            const nextActive = remaining[0]?.id ?? null;
            setActiveChapterId(nextActive);
          }
          return { ...b, chapters: remaining };
        }
        return b;
      })
    );
  }, [activeBookId, activeChapterId]);

  const handleDuplicateChapter = useCallback((id: number, targetBookId?: number) => {
    const bookId = targetBookId ?? activeBookId;
    if (bookId === null) return;
    setBooks((prevBooks) =>
      prevBooks.map((b) => {
        if (b.id === bookId) {
          const chapterToDupe = b.chapters.find((c) => c.id === id);
          if (!chapterToDupe) return b;
          const newChapId = b.chapters.length > 0 ? Math.max(...b.chapters.map((c) => c.id)) + 1 : 1;
          const newChapter: Chapter = {
            ...chapterToDupe,
            id: newChapId,
            title: `${chapterToDupe.title} (Cópia)`,
          };
          if (b.id === activeBookId) {
            setActiveChapterId(newChapId);
          }
          return { ...b, chapters: [...b.chapters, newChapter] };
        }
        return b;
      })
    );
  }, [activeBookId]);

  return (
    <SidebarContext.Provider
      value={{
        books,
        activeBookId,
        chapters,
        activeChapterId,
        bookTitle,
        activeView,
        setBooks,
        setActiveBookId,
        setChapters,
        setActiveChapterId,
        setBookTitle,
        setActiveView,
        handleAddBook,
        handleDeleteBook,
        handleAddChapter,
        handleDeleteChapter,
        handleDuplicateChapter,
        isCollapsed,
        setIsCollapsed,
        toggleSidebar,
        isLoadingBooks,
        booksError,
        loadingChapterIds,
        loadChapters,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error('useSidebar must be used within a SidebarContext');
  }
  return context;
}
