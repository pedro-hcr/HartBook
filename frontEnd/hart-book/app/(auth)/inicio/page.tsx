'use client';

import { useRouter } from 'next/navigation';
import { CreateEbookDialog } from '@/features/shared/ui';
import { BookCard, EmptyBookCard } from '@/features/home/components/BookCard';
import { Icons } from '@/features/shared/ui/icons';
import { Card, CardContent } from '@/features/shared/ui/Card';

import { useEffect, useState } from 'react';
import type { EbookResponse } from '@/schemas/ebook.schema';
import { getEbooksByOrganization } from '@/features/editor/handlers/get-ebooks';

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=400&fit=crop';

export default function InicioPage() {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [ebooks, setEbooks] = useState<EbookResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const organizationId = localStorage.getItem('organizationId');
    if (!organizationId) {
      setIsLoading(false);
      return;
    }

    getEbooksByOrganization(organizationId).then((result) => {
      if (result.success) setEbooks(result.ebooks);
      else setLoadError(result.message);
      setIsLoading(false);
    });
  }, []);

  const navigateToEditor = (bookId?: string | number) => {
    if (bookId) {
      router.push('/editor/' + bookId + '/1');
    } else {
      router.push('/editor/1');
    }
  };

  return (
    <div className="flex-1 max-w-7xl mx-auto w-full font-inter px-6 py-8">

      {/* Header Section */}
      <header className="mb-12 section-header" style={{ opacity: 0, animation: 'fadeInUp 0.6s ease-out 0.1s forwards' }}>
        <h1 className="text-4xl font-bold text-slate-950 tracking-[-0.02em] leading-[1.05]">Bom dia! Vamos começar?</h1>
        <p className="mt-2 text-base text-slate-500 leading-relaxed max-w-xl">
          Continue escrevendo seus eBooks ou comece um novo projeto.
        </p>
      </header>

      {/* Books Section */}
      <section aria-labelledby="books-heading">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <h2 id="books-heading" className="text-2xl font-semibold text-slate-950 tracking-tight">Meus livros</h2>
            <p className="mt-1 text-sm text-slate-500">{ebooks.length} livro{ebooks.length !== 1 ? 's' : ''} criado{ebooks.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium
              hover:bg-indigo-700
              active:scale-[0.97] active:bg-indigo-800
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2
              transition-all duration-200 ease-out
              shadow-sm hover:shadow-md"
            aria-label="Criar novo livro"
            style={{ opacity: 0, animation: 'fadeInUp 0.5s ease-out 0.2s forwards' }}
            onClick={() => setIsCreateOpen(true)}
          >
            <Icons.Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Novo livro</span>
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" role="list">
          {ebooks.map((book, index) => (
            <BookCard
              key={book.id}
              title={book.title}
              coverImage={DEFAULT_IMAGE}
              lastEdited={book.customTheme || 'Tema não definido'}
              onClick={() => navigateToEditor(book.id)}
              className="book-card"
              style={{
                opacity: 0,
                animation: `fadeInUp 0.5s ease-out ${0.15 + index * 0.08}s forwards`,
              }}
            />
          ))}
          <EmptyBookCard
            onClick={() => setIsCreateOpen(true)}
            className="book-card"
            style={{
              opacity: 0,
              animation: `fadeInUp 0.5s ease-out ${0.15 + ebooks.length * 0.08}s forwards`,
            }}
          />
        </div>

        {/* Empty State */}
        {ebooks.length === 0 && (
          <Card
            className="book-card bg-white/60 backdrop-blur-xl backdrop-saturate-150 border-slate-200/50 py-16 px-8 text-center"
            style={{ opacity: 0, animation: 'fadeInUp 0.6s ease-out 0.3s forwards' }}
          >
            <CardContent>
              <div className="inline-flex p-4 bg-indigo-100/50 rounded-2xl mb-5">
                <Icons.BookOpen className="w-12 h-12 text-indigo-600" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-medium text-slate-950 tracking-tight mb-2">Nenhum livro ainda</h3>
              <p className="text-slate-500 mb-6 max-w-sm mx-auto leading-relaxed">
                Comece criando seu primeiro eBook hoje mesmo. É rápido, simples e gratuito.
              </p>
              <button
                className="btn-primary inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium
                  hover:bg-indigo-700
                  active:scale-[0.97] active:bg-indigo-800
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2
                  transition-all duration-200 ease-out
                  shadow-sm hover:shadow-md"
                onClick={() => setIsCreateOpen(true)}
              >
                <Icons.Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
                Criar primeiro livro
              </button>
            </CardContent>
          </Card>
        )}
      </section>
      <CreateEbookDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </div>
  );
}